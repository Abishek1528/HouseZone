CREATE TABLE IF NOT EXISTS jobseeker_notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    recipient_mobile VARCHAR(20) NOT NULL,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    company_name VARCHAR(255),
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_jobseeker_notifications_recipient_created (recipient_mobile, created_at)
);
