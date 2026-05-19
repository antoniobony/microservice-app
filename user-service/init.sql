-- Users table
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  avatar VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Refresh tokens table
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  token VARCHAR(500) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Update trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Seed admin user (password: Admin123!)
INSERT INTO users (name, email, password, role) VALUES
  ('Admin User', 'admin@example.com', '$2a$10$rQnE9dKBnSQoqXaK1Z6L0.9kH2vN8X3mP5tY7uI1wE4sF6gJ8lM2O', 'admin'),
  ('Jane Doe', 'jane@example.com', '$2a$10$rQnE9dKBnSQoqXaK1Z6L0.9kH2vN8X3mP5tY7uI1wE4sF6gJ8lM2O', 'user'),
  ('John Smith', 'john@example.com', '$2a$10$rQnE9dKBnSQoqXaK1Z6L0.9kH2vN8X3mP5tY7uI1wE4sF6gJ8lM2O', 'user')
ON CONFLICT (email) DO NOTHING;
