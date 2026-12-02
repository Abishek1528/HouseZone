-- Keep residential door numbers, postcodes, and phone numbers as text.
ALTER TABLE resowndet
  MODIFY COLUMN roDoor VARCHAR(50) NOT NULL,
  MODIFY COLUMN roPin VARCHAR(10) NOT NULL,
  MODIFY COLUMN roPhNo VARCHAR(20) NOT NULL;
