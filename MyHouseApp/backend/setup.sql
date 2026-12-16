-- Use the configured database
USE cdmrental;

-- 1. signup table (for user authentication)
CREATE TABLE IF NOT EXISTS signup (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    age INT NOT NULL,
    contact_number VARCHAR(20) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. signup_log table (for logging login events)
CREATE TABLE IF NOT EXISTS signup_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES signup(id) ON DELETE CASCADE
);

-- 3. resowndet table (residential owner details)
CREATE TABLE IF NOT EXISTS resowndet (
    roNo INT AUTO_INCREMENT PRIMARY KEY,
    roName VARCHAR(255) NOT NULL,
    roDoor VARCHAR(50) NOT NULL,
    roStreet VARCHAR(255) NOT NULL,
    roArea VARCHAR(255) NOT NULL,
    roPin VARCHAR(10) NOT NULL,
    roCity VARCHAR(100) NOT NULL,
    roPhNo VARCHAR(20) NOT NULL,
    approval_status VARCHAR(20) NOT NULL DEFAULT 'approved',
    payment_method VARCHAR(20) NULL,
    payment_status VARCHAR(20) NULL,
    rental_type VARCHAR(20) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. resownho table (residential house details)
CREATE TABLE IF NOT EXISTS resownho (
    roNo INT PRIMARY KEY,
    facing_direction VARCHAR(50),
    hall_length DECIMAL(10,2),
    hall_breadth DECIMAL(10,2),
    number_of_bedrooms INT,
    kitchen_length DECIMAL(10,2),
    kitchen_breadth DECIMAL(10,2),
    number_of_bathrooms INT,
    bathroom1_type VARCHAR(50),
    bathroom2_type VARCHAR(50),
    bathroom3_type VARCHAR(50),
    bathroom1_access VARCHAR(50),
    bathroom2_access VARCHAR(50),
    bathroom3_access VARCHAR(50),
    floor_number INT,
    parking_2wheeler VARCHAR(10) NOT NULL DEFAULT 'No',
    parking_4wheeler VARCHAR(10) NOT NULL DEFAULT 'No',
    FOREIGN KEY (roNo) REFERENCES resowndet(roNo) ON DELETE CASCADE
);

-- 5. bedroom_sizes table
CREATE TABLE IF NOT EXISTS bedroom_sizes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    roNo INT NOT NULL,
    bedroom_number INT NOT NULL,
    length DECIMAL(10,2),
    breadth DECIMAL(10,2),
    FOREIGN KEY (roNo) REFERENCES resowndet(roNo) ON DELETE CASCADE
);

-- 6. resownpay table
CREATE TABLE IF NOT EXISTS resownpay (
    roNo INT PRIMARY KEY,
    advance_amount DECIMAL(10,2),
    monthly_rent DECIMAL(10,2),
    lease_amount DECIMAL(10,2),
    images JSON,
    FOREIGN KEY (roNo) REFERENCES resowndet(roNo) ON DELETE CASCADE
);

-- 7. location table
CREATE TABLE IF NOT EXISTS location (
    id INT AUTO_INCREMENT PRIMARY KEY,
    roNo INT NOT NULL,
    street_breadth VARCHAR(20),
    bus_stop VARCHAR(20),
    bus_stop_distance INT,
    school VARCHAR(20),
    school_distance INT,
    shopping_mall VARCHAR(20),
    shopping_mall_distance INT,
    bank VARCHAR(20),
    bank_distance INT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (roNo) REFERENCES resowndet(roNo) ON DELETE CASCADE
);

-- 8. conditions table
CREATE TABLE IF NOT EXISTS conditions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    roNo INT NOT NULL,
    condition_numbers TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (roNo) REFERENCES resowndet(roNo) ON DELETE CASCADE
);

-- 9. restenant table (residential tenant)
CREATE TABLE IF NOT EXISTS restenant (
    id INT AUTO_INCREMENT PRIMARY KEY,
    roNo INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    job VARCHAR(255),
    salary_per_month DECIMAL(10,2),
    native_place VARCHAR(255),
    current_address TEXT,
    mobile_number VARCHAR(20),
    alternate_number VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (roNo) REFERENCES resowndet(roNo) ON DELETE CASCADE
);

-- 10. businessownerdet table
CREATE TABLE IF NOT EXISTS businessownerdet (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name_of_person VARCHAR(255) NOT NULL,
    door_no VARCHAR(50) NOT NULL,
    street VARCHAR(255) NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    area VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    contact_no VARCHAR(20) NOT NULL,
    approval_status VARCHAR(20) NOT NULL DEFAULT 'approved',
    payment_method VARCHAR(20) NULL,
    payment_status VARCHAR(20) NULL,
    rental_type VARCHAR(20) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 11. businessownerpro table
CREATE TABLE IF NOT EXISTS businessownerpro (
    id INT AUTO_INCREMENT PRIMARY KEY,
    businessownerdet_id INT NOT NULL,
    property_type VARCHAR(100),
    door_facing VARCHAR(50),
    hall_length DECIMAL(10,2),
    hall_breadth DECIMAL(10,2),
    kitchen_available BOOLEAN DEFAULT FALSE,
    washroom_available BOOLEAN DEFAULT FALSE,
    floor_number INT,
    parking_2wheeler BOOLEAN DEFAULT FALSE,
    parking_4wheeler BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (businessownerdet_id) REFERENCES businessownerdet(id) ON DELETE CASCADE
);

-- 12. businessownerrent table
CREATE TABLE IF NOT EXISTS businessownerrent (
    id INT AUTO_INCREMENT PRIMARY KEY,
    businessownerdet_id INT NOT NULL,
    monthly_rent DECIMAL(10,2),
    advance_amount DECIMAL(10,2),
    lease_amount DECIMAL(10,2),
    images JSON,
    FOREIGN KEY (businessownerdet_id) REFERENCES businessownerdet(id) ON DELETE CASCADE
);

-- Business owner location details maintained by admins
CREATE TABLE IF NOT EXISTS businesslocation (
    id INT AUTO_INCREMENT PRIMARY KEY,
    businessownerdet_id INT NOT NULL,
    street_breadth DECIMAL(10,2) NULL,
    bus_stop VARCHAR(255) NULL,
    bus_stop_distance DECIMAL(10,2) NULL,
    bank VARCHAR(255) NULL,
    bank_distance DECIMAL(10,2) NULL,
    UNIQUE KEY uq_businesslocation_businessownerdet_id (businessownerdet_id),
    FOREIGN KEY (businessownerdet_id) REFERENCES businessownerdet(id) ON DELETE CASCADE
);

-- 13. buitenant table (business tenant)
CREATE TABLE IF NOT EXISTS buitenant (
    id INT AUTO_INCREMENT PRIMARY KEY,
    boNo INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    job VARCHAR(255),
    salary_per_month DECIMAL(10,2),
    native_place VARCHAR(255),
    current_address TEXT,
    mobile_number VARCHAR(20),
    alternate_number VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (boNo) REFERENCES businessownerdet(id) ON DELETE CASCADE
);

-- 14. vehiclesowndet table
CREATE TABLE IF NOT EXISTS vehiclesowndet (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name_of_person VARCHAR(255) NOT NULL,
    door_no VARCHAR(50) NOT NULL,
    street VARCHAR(255) NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    area VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    contact_no VARCHAR(20) NOT NULL,
    approval_status VARCHAR(20) NOT NULL DEFAULT 'approved',
    payment_method VARCHAR(20) NULL,
    payment_status VARCHAR(20) NULL,
    rental_type VARCHAR(20) NULL,
    advance_amount DECIMAL(10,2) NULL,
    monthly_rent DECIMAL(10,2) NULL,
    lease_amount DECIMAL(10,2) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 15. vehiclesdet table
CREATE TABLE IF NOT EXISTS vehiclesdet (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vehiclesowndet_id INT NOT NULL,
    vehicle_type VARCHAR(50) NOT NULL,
    vehicle_name VARCHAR(100) NOT NULL,
    vehicle_model VARCHAR(100) NOT NULL,
    seat_capacity INT NOT NULL,
    fuel_type VARCHAR(50) NOT NULL,
    ac_charge_per_day DECIMAL(10,2),
    ac_charge_per_km DECIMAL(10,2),
    ac_waiting_charge_per_hour DECIMAL(10,2),
    ac_waiting_charge_per_night DECIMAL(10,2),
    ac_fixed BOOLEAN DEFAULT FALSE,
    nonac_charge_per_day DECIMAL(10,2),
    nonac_charge_per_km DECIMAL(10,2),
    nonac_waiting_charge_per_hour DECIMAL(10,2),
    nonac_waiting_charge_per_night DECIMAL(10,2),
    nonac_fixed BOOLEAN DEFAULT FALSE,
    vehicle_images JSON,
    image1 VARCHAR(500),
    image2 VARCHAR(500),
    image3 VARCHAR(500),
    image4 VARCHAR(500),
    image5 VARCHAR(500),
    image6 VARCHAR(500),
    image7 VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_vehicles_owner FOREIGN KEY (vehiclesowndet_id) REFERENCES vehiclesowndet(id) ON DELETE CASCADE
);

-- 16. vehtenant table (vehicle tenant)
CREATE TABLE IF NOT EXISTS vehtenant (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vehicleId INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    job VARCHAR(255),
    salary_per_month DECIMAL(10,2),
    native_place VARCHAR(255),
    current_address TEXT,
    mobile_number VARCHAR(20),
    alternate_number VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicleId) REFERENCES vehiclesdet(id) ON DELETE CASCADE
);

-- 17. machinaryowndet table
CREATE TABLE IF NOT EXISTS machinaryowndet (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name_of_person VARCHAR(255) NOT NULL,
    door_no VARCHAR(50) NOT NULL,
    street VARCHAR(255) NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    area VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    contact_no VARCHAR(20) NOT NULL,
    approval_status VARCHAR(20) NOT NULL DEFAULT 'approved',
    payment_method VARCHAR(20) NULL,
    payment_status VARCHAR(20) NULL,
    rental_type VARCHAR(20) NULL,
    advance_amount DECIMAL(10,2) NULL,
    monthly_rent DECIMAL(10,2) NULL,
    lease_amount DECIMAL(10,2) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 18. machinarydet table
CREATE TABLE IF NOT EXISTS machinarydet (
    id INT AUTO_INCREMENT PRIMARY KEY,
    machinaryowndet_id INT NOT NULL,
    machinery_type VARCHAR(50) NOT NULL,
    machinery_name VARCHAR(100) NOT NULL,
    machinery_model VARCHAR(100) NOT NULL,
    charge_per_day DECIMAL(10,2),
    charge_per_km DECIMAL(10,2),
    waiting_charge_per_hour DECIMAL(10,2),
    waiting_charge_per_night DECIMAL(10,2),
    is_fixed BOOLEAN DEFAULT FALSE,
    machinery_images JSON,
    image1 VARCHAR(500),
    image2 VARCHAR(500),
    image3 VARCHAR(500),
    image4 VARCHAR(500),
    image5 VARCHAR(500),
    image6 VARCHAR(500),
    image7 VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_machinery_owner FOREIGN KEY (machinaryowndet_id) REFERENCES machinaryowndet(id) ON DELETE CASCADE
);

-- 19. mactenant table (machinery tenant)
CREATE TABLE IF NOT EXISTS mactenant (
    id INT AUTO_INCREMENT PRIMARY KEY,
    machineryId INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    job VARCHAR(255),
    salary_per_month DECIMAL(10,2),
    native_place VARCHAR(255),
    current_address TEXT,
    mobile_number VARCHAR(20),
    alternate_number VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (machineryId) REFERENCES machinarydet(id) ON DELETE CASCADE
);

-- 20. jobgiverdet table (job giver personal info)
CREATE TABLE IF NOT EXISTS jobgiverdet (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    shop_name VARCHAR(255) NOT NULL,
    shop_type VARCHAR(100) NOT NULL,
    area VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    landmark VARCHAR(255),
    contact VARCHAR(20) NOT NULL,
    alternate_number VARCHAR(20),
    approval_status VARCHAR(20) NOT NULL DEFAULT 'approved',
    payment_method VARCHAR(20) NULL,
    payment_status VARCHAR(20) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 21. jobgiverjob table (job details)
CREATE TABLE IF NOT EXISTS jobgiverjob (
    id INT AUTO_INCREMENT PRIMARY KEY,
    jobgiverdet_id INT NOT NULL,
    job_title VARCHAR(255) NOT NULL,
    employment_type VARCHAR(50) NOT NULL, -- values: 'full-time', 'part-time'
    age VARCHAR(50) NOT NULL, -- values: 'Any', '20-30', '30-40', '40-50'
    gender VARCHAR(50) NOT NULL,
    education VARCHAR(100) NOT NULL,
    experience_year VARCHAR(50) NOT NULL,
    experience_field VARCHAR(255) NOT NULL,
    working_time_start VARCHAR(50) NOT NULL,
    working_time_end VARCHAR(50) NOT NULL,
    working_timings VARCHAR(255),
    FOREIGN KEY (jobgiverdet_id) REFERENCES jobgiverdet(id) ON DELETE CASCADE
);

-- 22. jobgiversalary table (salary and skills)
CREATE TABLE IF NOT EXISTS jobgiversalary (
    id INT AUTO_INCREMENT PRIMARY KEY,
    jobgiverdet_id INT NOT NULL,
    salary_offering VARCHAR(100) NOT NULL,
    other_skills TEXT,
    shop_photo1 VARCHAR(500),
    shop_photo2 VARCHAR(500),
    shop_photo3 VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (jobgiverdet_id) REFERENCES jobgiverdet(id) ON DELETE CASCADE
);
-- 23. jobseeker table (job seeker details)
CREATE TABLE IF NOT EXISTS jobseeker (      
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    mobile_number VARCHAR(20) NOT NULL,
    age INT NOT NULL,
    gender VARCHAR(50) NOT NULL,
    area VARCHAR(255),
    city VARCHAR(255),
    contact_no VARCHAR(20),
    aadhar_number VARCHAR(20),
    profile_picture VARCHAR(500),
    experience VARCHAR(50) NOT NULL,
    education VARCHAR(255) NOT NULL,
    experience_years VARCHAR(50),
    last_working_shop VARCHAR(255),
    add_experience TEXT,
    can_join_immediately VARCHAR(50) NOT NULL,
    preferred_employment_type VARCHAR(50), -- values: 'full-time', 'part-time', 'any'
    job_giver_job_id INT,
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (job_giver_job_id) REFERENCES jobgiverdet(id) ON DELETE CASCADE
);

-- 24. job_seeker_profiles table (job seeker add my profile data)
CREATE TABLE IF NOT EXISTS job_seeker_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    signup_id INT,
    name VARCHAR(255) NOT NULL,
    age VARCHAR(50) NOT NULL, -- age range, e.g. '18-30'
    gender VARCHAR(50) NOT NULL,
    education VARCHAR(100) NOT NULL,
    experience_status VARCHAR(20) NOT NULL, -- values: 'fresher', 'experienced'
    experience_years VARCHAR(50), -- only if experience_status = 'experienced'
    experience_field VARCHAR(255), -- only if experience_status = 'experienced'
    area VARCHAR(255),
    city VARCHAR(255),
    aadhar VARCHAR(12),
    phone_number VARCHAR(15),
    can_join_immediately VARCHAR(5), -- values: 'yes', 'no'
    profile_picture VARCHAR(500),
    payment_method VARCHAR(20),
    payment_status VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (signup_id) REFERENCES signup(id) ON DELETE SET NULL
);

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

-- 25. job_titles table (master job titles for job forms)
CREATE TABLE IF NOT EXISTS job_titles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed default job titles if not present
INSERT IGNORE INTO job_titles (title) VALUES
('Manager'),
('Cashier'),
('Salesperson'),
('Accountant'),
('Supervisor'),
('Helper');

-- 26. job_areas table (master job areas for job forms)
CREATE TABLE IF NOT EXISTS job_areas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed default job areas if not present
INSERT IGNORE INTO job_areas (name) VALUES
('Vandigate'),
('Ammapettai'),
('Omakulam'),
('Anamalai Nagar'),
('Chidambaram Town');
