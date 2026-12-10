-- ============================================================================
-- ARCHIVO: backend/database/schema.sql (Parte 1/2)
-- DESCRIPCIÓN: Esquema relacional completo para Supabase (PostgreSQL)
-- ============================================================================

-- Habilitar extensión para generar UUIDs seguros
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABLA: businesses (Configuración del comercio, marca y reglas de lealtad)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS businesses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(80) UNIQUE NOT NULL,
    name VARCHAR(120) NOT NULL,
    reward_title VARCHAR(160) NOT NULL DEFAULT '1 Producto Gratis',
    stamps_required INTEGER NOT NULL DEFAULT 10 CHECK (stamps_required BETWEEN 2 AND 30),
    primary_color VARCHAR(7) NOT NULL DEFAULT '#111827',
    secondary_color VARCHAR(7) NOT NULL DEFAULT '#F59E0B',
    text_color VARCHAR(7) NOT NULL DEFAULT '#FFFFFF',
    logo_url TEXT,
    strip_url TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. TABLA: staff_users (Cajeros y Administradores con acceso por PIN)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS staff_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('cashier', 'admin')),
    pin_hash VARCHAR(255) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. TABLA: customers (Clientes finales registrados en el comercio)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    full_name VARCHAR(120) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(160),
    birth_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (business_id, phone)
);

-- ----------------------------------------------------------------------------
-- 4. TABLA: loyalty_passes (Tarjeta digital / Pase único de cada cliente)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS loyalty_passes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    serial_number VARCHAR(64) UNIQUE NOT NULL,
    current_stamps INTEGER NOT NULL DEFAULT 0 CHECK (current_stamps >= 0),
    total_stamps_earned INTEGER NOT NULL DEFAULT 0 CHECK (total_stamps_earned >= 0),
    total_rewards_redeemed INTEGER NOT NULL DEFAULT 0 CHECK (total_rewards_redeemed >= 0),
    wallet_provider VARCHAR(20) NOT NULL DEFAULT 'pwa' CHECK (wallet_provider IN ('pwa', 'apple', 'google')),
    push_token TEXT,
    last_visit_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (business_id, customer_id)
);

-- ----------------------------------------------------------------------------
-- 5. TABLA: stamp_transactions (Historial auditable de movimientos)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS stamp_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    pass_id UUID NOT NULL REFERENCES loyalty_passes(id) ON DELETE CASCADE,
    staff_id UUID REFERENCES staff_users(id) ON DELETE SET NULL,
    type VARCHAR(20) NOT NULL CHECK (type IN ('earn', 'redeem', 'adjust')),
    stamps_delta INTEGER NOT NULL,
    note VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. ÍNDICES DE RENDIMIENTO (Búsquedas instantáneas al escanear QR y métricas)
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_passes_serial ON loyalty_passes(serial_number);
CREATE INDEX IF NOT EXISTS idx_passes_business ON loyalty_passes(business_id);
CREATE INDEX IF NOT EXISTS idx_transactions_business_date ON stamp_transactions(business_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_pass ON stamp_transactions(pass_id);
CREATE INDEX IF NOT EXISTS idx_customers_business_phone ON customers(business_id, phone);
-- ============================================================================
-- ARCHIVO: backend/database/schema.sql (Parte 2/2)
-- DESCRIPCIÓN: Triggers, función atómica de sellos/canjes y datos iniciales
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 7. TRIGGER: Actualización automática de updated_at en businesses
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_businesses_updated_at ON businesses;
CREATE TRIGGER trg_businesses_updated_at
BEFORE UPDATE ON businesses
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- ----------------------------------------------------------------------------
-- 8. FUNCIÓN ATÓMICA RPC: Sumar sellos o canjear premio sin errores de concurrencia
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION process_loyalty_transaction(
    p_serial_number VARCHAR,
    p_staff_id UUID,
    p_type VARCHAR,
    p_amount INTEGER,
    p_note VARCHAR DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_pass loyalty_passes%ROWTYPE;
    v_business businesses%ROWTYPE;
    v_new_stamps INTEGER;
    v_delta INTEGER;
BEGIN
    SELECT * INTO v_pass
    FROM loyalty_passes
    WHERE serial_number = p_serial_number
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pase no encontrado';
    END IF;

    SELECT * INTO v_business
    FROM businesses
    WHERE id = v_pass.business_id AND active = TRUE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Comercio inactivo o no encontrado';
    END IF;

    IF p_type = 'earn' THEN
        IF p_amount <= 0 OR p_amount > 20 THEN
            RAISE EXCEPTION 'Cantidad de sellos inválida para acumular';
        END IF;

        v_new_stamps := v_pass.current_stamps + p_amount;
        v_delta := p_amount;

        UPDATE loyalty_passes
        SET current_stamps = v_new_stamps,
            total_stamps_earned = total_stamps_earned + p_amount,
            last_visit_at = NOW()
        WHERE id = v_pass.id;

    ELSIF p_type = 'redeem' THEN
        IF v_pass.current_stamps < v_business.stamps_required THEN
            RAISE EXCEPTION 'Sellos insuficientes para canjear el premio';
        END IF;

        v_new_stamps := v_pass.current_stamps - v_business.stamps_required;
        v_delta := -v_business.stamps_required;

        UPDATE loyalty_passes
        SET current_stamps = v_new_stamps,
            total_rewards_redeemed = total_rewards_redeemed + 1,
            last_visit_at = NOW()
        WHERE id = v_pass.id;

    ELSE
        RAISE EXCEPTION 'Tipo de transacción no soportado';
    END IF;

    INSERT INTO stamp_transactions (business_id, pass_id, staff_id, type, stamps_delta, note)
    VALUES (v_pass.business_id, v_pass.id, p_staff_id, p_type, v_delta, p_note);

    RETURN jsonb_build_object(
        'pass_id', v_pass.id,
        'serial_number', v_pass.serial_number,
        'current_stamps', v_new_stamps,
        'stamps_required', v_business.stamps_required,
        'can_redeem', (v_new_stamps >= v_business.stamps_required)
    );
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- 9. DATOS SEMILLA (Comercio de prueba + Admin PIN: 1234 + Cajero PIN: 0000)
-- ----------------------------------------------------------------------------
INSERT INTO businesses (id, slug, name, reward_title, stamps_required, primary_color, secondary_color)
VALUES (
    '11111111-1111-1111-1111-111111111111',
    'mi-comercio',
    'Café & Cocina Artesanal',
    '1 Bebida o Producto Gratis',
    8,
    '#18181B',
    '#F59E0B'
) ON CONFLICT (slug) DO NOTHING;

INSERT INTO staff_users (business_id, name, role, pin_hash)
VALUES
    ('11111111-1111-1111-1111-111111111111', 'Administrador Principal', 'admin', '1234'),
    ('11111111-1111-1111-1111-111111111111', 'Caja Turno 1', 'cashier', '0000')
ON CONFLICT DO NOTHING;
