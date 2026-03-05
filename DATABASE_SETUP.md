# 🗄️ DeliverPro — Instructions Base de Données PostgreSQL

## ⚡ Installation Rapide

### 1. Installer PostgreSQL
```bash
# Ubuntu/Debian
sudo apt update && sudo apt install postgresql postgresql-contrib

# Windows: Télécharger sur https://www.postgresql.org/download/windows/
# macOS: brew install postgresql
```

### 2. Créer la base de données
```bash
sudo -u postgres psql

CREATE DATABASE deliverpro;
CREATE USER deliverpro_user WITH PASSWORD 'VotreMotDePasse123!';
GRANT ALL PRIVILEGES ON DATABASE deliverpro TO deliverpro_user;
\c deliverpro
```

---

## 📋 Schéma Complet — Toutes les Tables

```sql
-- ============================
-- TABLE: users
-- ============================
CREATE TABLE users (
    id          SERIAL PRIMARY KEY,
    nom         VARCHAR(100) NOT NULL,
    email       VARCHAR(150) UNIQUE NOT NULL,
    password    VARCHAR(255) NOT NULL,        -- Hash bcrypt
    role        VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'livreur')),
    telephone   VARCHAR(20),
    actif       BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMP DEFAULT NOW(),
    updated_at  TIMESTAMP DEFAULT NOW()
);

-- ============================
-- TABLE: entreprises
-- ============================
CREATE TABLE entreprises (
    id              SERIAL PRIMARY KEY,
    nom             VARCHAR(150) NOT NULL,
    adresse         TEXT,
    telephone       VARCHAR(20),
    date_creation   DATE DEFAULT CURRENT_DATE,
    created_at      TIMESTAMP DEFAULT NOW()
);

-- ============================
-- TABLE: commandes
-- ============================
CREATE TABLE commandes (
    id              SERIAL PRIMARY KEY,
    entreprise_id   INTEGER NOT NULL REFERENCES entreprises(id) ON DELETE RESTRICT,
    livreur_id      INTEGER REFERENCES users(id) ON DELETE SET NULL,
    client_nom      VARCHAR(150) NOT NULL,
    adresse         TEXT NOT NULL,
    telephone       VARCHAR(20),
    prix            DECIMAL(10, 2) NOT NULL DEFAULT 0,
    cout_livraison  DECIMAL(10, 2) NOT NULL DEFAULT 0,
    depense         DECIMAL(10, 2) DEFAULT 0,
    statut          VARCHAR(20) NOT NULL DEFAULT 'en attente'
                    CHECK (statut IN ('en attente', 'en cours', 'livrée', 'payée')),
    date            DATE NOT NULL DEFAULT CURRENT_DATE,
    date_livraison  TIMESTAMP,
    date_paiement   TIMESTAMP,
    notes           TEXT,
    created_at      TIMESTAMP DEFAULT NOW(),
    updated_at      TIMESTAMP DEFAULT NOW()
);

-- ============================
-- TABLE: transactions
-- ============================
CREATE TABLE transactions (
    id              SERIAL PRIMARY KEY,
    type            VARCHAR(10) NOT NULL CHECK (type IN ('revenu', 'depense')),
    montant         DECIMAL(10, 2) NOT NULL,
    label           VARCHAR(255) NOT NULL,
    commande_id     INTEGER REFERENCES commandes(id) ON DELETE SET NULL,
    entreprise_id   INTEGER REFERENCES entreprises(id) ON DELETE SET NULL,
    user_id         INTEGER REFERENCES users(id) ON DELETE SET NULL,
    date            DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at      TIMESTAMP DEFAULT NOW()
);

-- ============================
-- TABLE: objectifs
-- ============================
CREATE TABLE objectifs (
    id          SERIAL PRIMARY KEY,
    type        VARCHAR(20) NOT NULL CHECK (type IN ('revenu', 'depense')),
    montant     DECIMAL(10, 2) NOT NULL,
    periode     VARCHAR(20) DEFAULT 'mensuel' CHECK (periode IN ('hebdomadaire', 'mensuel', 'annuel')),
    label       VARCHAR(200),
    mois        INTEGER CHECK (mois BETWEEN 1 AND 12),
    annee       INTEGER,
    created_at  TIMESTAMP DEFAULT NOW()
);

-- ============================
-- TABLE: depenses_manuelles
-- ============================
CREATE TABLE depenses_manuelles (
    id              SERIAL PRIMARY KEY,
    label           VARCHAR(255) NOT NULL,
    montant         DECIMAL(10, 2) NOT NULL,
    entreprise_id   INTEGER REFERENCES entreprises(id) ON DELETE SET NULL,
    date            DATE DEFAULT CURRENT_DATE,
    created_at      TIMESTAMP DEFAULT NOW()
);

-- ============================
-- TABLE: audit_log (Sécurité)
-- ============================
CREATE TABLE audit_log (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER REFERENCES users(id),
    action      VARCHAR(100) NOT NULL,
    table_name  VARCHAR(50),
    record_id   INTEGER,
    details     JSONB,
    ip_address  VARCHAR(45),
    created_at  TIMESTAMP DEFAULT NOW()
);
```

---

## 📊 Index de Performance

```sql
-- Index critiques pour les requêtes fréquentes
CREATE INDEX idx_commandes_livreur     ON commandes(livreur_id);
CREATE INDEX idx_commandes_entreprise  ON commandes(entreprise_id);
CREATE INDEX idx_commandes_statut      ON commandes(statut);
CREATE INDEX idx_commandes_date        ON commandes(date);
CREATE INDEX idx_transactions_type     ON transactions(type);
CREATE INDEX idx_transactions_date     ON transactions(date);
CREATE INDEX idx_transactions_entreprise ON transactions(entreprise_id);
CREATE INDEX idx_users_email           ON users(email);
CREATE INDEX idx_users_role            ON users(role);
```

---

## 🔧 Vues Utiles (Views)

```sql
-- Vue: Résumé financier global
CREATE OR REPLACE VIEW vue_resume_financier AS
SELECT
    SUM(CASE WHEN type = 'revenu'  THEN montant ELSE 0 END) AS revenus_total,
    SUM(CASE WHEN type = 'depense' THEN montant ELSE 0 END) AS depenses_total,
    SUM(CASE WHEN type = 'revenu'  THEN montant ELSE 0 END) -
    SUM(CASE WHEN type = 'depense' THEN montant ELSE 0 END) AS benefice_net
FROM transactions;

-- Vue: Résumé par entreprise
CREATE OR REPLACE VIEW vue_entreprises_stats AS
SELECT
    e.id,
    e.nom,
    COUNT(c.id)                                                         AS nb_commandes,
    COALESCE(SUM(CASE WHEN t.type='revenu'  THEN t.montant END), 0)    AS revenus,
    COALESCE(SUM(CASE WHEN t.type='depense' THEN t.montant END), 0)    AS depenses,
    COALESCE(SUM(CASE WHEN t.type='revenu'  THEN t.montant END), 0) -
    COALESCE(SUM(CASE WHEN t.type='depense' THEN t.montant END), 0)    AS benefice
FROM entreprises e
LEFT JOIN commandes c ON c.entreprise_id = e.id
LEFT JOIN transactions t ON t.entreprise_id = e.id
GROUP BY e.id, e.nom;

-- Vue: Performance livreurs
CREATE OR REPLACE VIEW vue_livreurs_stats AS
SELECT
    u.id,
    u.nom,
    COUNT(c.id)                                           AS total_commandes,
    COUNT(CASE WHEN c.statut IN ('livrée','payée') THEN 1 END) AS commandes_livrees,
    COUNT(CASE WHEN c.statut = 'payée' THEN 1 END)        AS commandes_payees,
    COALESCE(SUM(CASE WHEN c.statut='payée' THEN c.prix END), 0) AS montant_encaisse
FROM users u
LEFT JOIN commandes c ON c.livreur_id = u.id
WHERE u.role = 'livreur'
GROUP BY u.id, u.nom;
```

---

## 🌱 Données de Test (Seed)

```sql
-- Insérer admin
INSERT INTO users (nom, email, password, role) VALUES
('Admin Principal', 'admin@deliverpro.com', '$2b$10$HASH_BCRYPT_ICI', 'admin');

-- Insérer livreurs
INSERT INTO users (nom, email, password, role, telephone) VALUES
('Jean Dupont',  'jean@deliverpro.com',  '$2b$10$HASH', 'livreur', '06 12 34 56 78'),
('Marie Martin', 'marie@deliverpro.com', '$2b$10$HASH', 'livreur', '06 98 76 54 32');

-- Insérer entreprises
INSERT INTO entreprises (nom, adresse, telephone) VALUES
('TechShop Paris',  '12 Rue de la Paix, Paris 1',    '01 23 45 67 89'),
('Mode & Style',    '45 Avenue Victor Hugo, Lyon',    '04 56 78 90 12'),
('Électro Plus',    '78 Boulevard Pasteur, Marseille', '04 91 23 45 67');

-- Insérer objectifs
INSERT INTO objectifs (type, montant, periode, label, mois, annee) VALUES
('revenu',  5000, 'mensuel', 'Objectif revenu mensuel',    EXTRACT(MONTH FROM NOW()), EXTRACT(YEAR FROM NOW())),
('depense', 2000, 'mensuel', 'Budget dépenses maximum',    EXTRACT(MONTH FROM NOW()), EXTRACT(YEAR FROM NOW()));
```

---

## 🔐 Trigger Auto-transaction

```sql
-- Créer transaction automatiquement quand statut = 'payée'
CREATE OR REPLACE FUNCTION auto_transaction_paiement()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.statut = 'payée' AND OLD.statut != 'payée' THEN
        -- Enregistrer revenu
        INSERT INTO transactions (type, montant, label, commande_id, entreprise_id, date)
        VALUES ('revenu', NEW.prix, 'Paiement commande #' || NEW.id, NEW.id, NEW.entreprise_id, CURRENT_DATE);

        -- Enregistrer dépense livraison
        INSERT INTO transactions (type, montant, label, commande_id, entreprise_id, date)
        VALUES ('depense', NEW.cout_livraison + NEW.depense, 'Coût livraison #' || NEW.id, NEW.id, NEW.entreprise_id, CURRENT_DATE);

        -- Mettre à jour la date de paiement
        NEW.date_paiement := NOW();
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_paiement
BEFORE UPDATE ON commandes
FOR EACH ROW EXECUTE FUNCTION auto_transaction_paiement();
```

---

## 🔗 Variables d'environnement (.env)

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=deliverpro
DB_USER=deliverpro_user
DB_PASSWORD=VotreMotDePasse123!
JWT_SECRET=votre_cle_secrete_jwt_tres_longue
JWT_EXPIRY=7d
```

---

## 🛠️ Requêtes SQL Courantes

```sql
-- Dashboard: Revenu du mois
SELECT SUM(montant) FROM transactions
WHERE type='revenu' AND DATE_TRUNC('month', date) = DATE_TRUNC('month', NOW());

-- Commandes en attente par livreur
SELECT u.nom, COUNT(c.id) AS en_attente
FROM users u JOIN commandes c ON c.livreur_id = u.id
WHERE c.statut = 'en attente' GROUP BY u.nom;

-- Bénéfice par entreprise ce mois
SELECT e.nom, SUM(CASE WHEN t.type='revenu' THEN t.montant ELSE -t.montant END) AS benefice
FROM entreprises e LEFT JOIN transactions t ON t.entreprise_id = e.id
WHERE DATE_TRUNC('month', t.date) = DATE_TRUNC('month', NOW())
GROUP BY e.nom;
```

---

## 📦 Backend Recommandé

| Technologie | Usage |
|-------------|-------|
| Django REST Framework | API backend |
| djangorestframework-simplejwt | Auth JWT |
| psycopg2 | Connexion PostgreSQL |
| reportlab / weasyprint | Génération PDF |
| django-cors-headers | CORS pour frontend |
| channels + Redis | Temps réel WebSocket |

```bash
pip install django djangorestframework djangorestframework-simplejwt \
            psycopg2-binary django-cors-headers channels redis \
            reportlab Pillow
```
