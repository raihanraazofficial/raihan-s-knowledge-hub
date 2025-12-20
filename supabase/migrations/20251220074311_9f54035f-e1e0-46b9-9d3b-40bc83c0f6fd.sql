-- Clear existing delivery zones and add comprehensive Bangladesh zones
DELETE FROM delivery_zones;

-- Inside Dhaka City (Metropolitan) Areas
INSERT INTO delivery_zones (zone_type, area_name, is_active) VALUES
-- Dhaka North City Corporation
('inside_dhaka', 'Uttara', true),
('inside_dhaka', 'Mirpur', true),
('inside_dhaka', 'Pallabi', true),
('inside_dhaka', 'Kafrul', true),
('inside_dhaka', 'Cantonment', true),
('inside_dhaka', 'Banani', true),
('inside_dhaka', 'Gulshan', true),
('inside_dhaka', 'Baridhara', true),
('inside_dhaka', 'Mohakhali', true),
('inside_dhaka', 'Tejgaon', true),
('inside_dhaka', 'Farmgate', true),
('inside_dhaka', 'Karwan Bazar', true),
('inside_dhaka', 'Shahbagh', true),
('inside_dhaka', 'Hatirjheel', true),
('inside_dhaka', 'Badda', true),
('inside_dhaka', 'Rampura', true),
('inside_dhaka', 'Khilgaon', true),
('inside_dhaka', 'Bashundhara', true),
('inside_dhaka', 'Vatara', true),
-- Dhaka South City Corporation
('inside_dhaka', 'Motijheel', true),
('inside_dhaka', 'Paltan', true),
('inside_dhaka', 'Wari', true),
('inside_dhaka', 'Lalbagh', true),
('inside_dhaka', 'Hazaribagh', true),
('inside_dhaka', 'Dhanmondi', true),
('inside_dhaka', 'Lalmatia', true),
('inside_dhaka', 'Mohammadpur', true),
('inside_dhaka', 'Shyamoli', true),
('inside_dhaka', 'Adabor', true),
('inside_dhaka', 'Kalabagan', true),
('inside_dhaka', 'New Market', true),
('inside_dhaka', 'Elephant Road', true),
('inside_dhaka', 'Azimpur', true),
('inside_dhaka', 'Kamrangirchar', true),
('inside_dhaka', 'Jatrabari', true),
('inside_dhaka', 'Matuail', true),
('inside_dhaka', 'Demra', true),
('inside_dhaka', 'Shonir Akhra', true),
('inside_dhaka', 'Kadamtali', true),
('inside_dhaka', 'Keraniganj', true),
('inside_dhaka', 'Sutrapur', true),
('inside_dhaka', 'Kotwali', true),
('inside_dhaka', 'Sadarghat', true),
('inside_dhaka', 'Chawkbazar', true),
('inside_dhaka', 'Bangshal', true),
('inside_dhaka', 'Gulistan', true),
('inside_dhaka', 'Puran Dhaka', true);

-- All 8 Divisions with 64 Districts (Outside Dhaka City)

-- Dhaka Division (excluding Dhaka city, 12 other districts)
INSERT INTO delivery_zones (zone_type, division, district, is_active) VALUES
('outside_dhaka', 'Dhaka', 'Dhaka (Rural)', true),
('outside_dhaka', 'Dhaka', 'Gazipur', true),
('outside_dhaka', 'Dhaka', 'Narayanganj', true),
('outside_dhaka', 'Dhaka', 'Tangail', true),
('outside_dhaka', 'Dhaka', 'Kishoreganj', true),
('outside_dhaka', 'Dhaka', 'Manikganj', true),
('outside_dhaka', 'Dhaka', 'Munshiganj', true),
('outside_dhaka', 'Dhaka', 'Narsingdi', true),
('outside_dhaka', 'Dhaka', 'Faridpur', true),
('outside_dhaka', 'Dhaka', 'Gopalganj', true),
('outside_dhaka', 'Dhaka', 'Madaripur', true),
('outside_dhaka', 'Dhaka', 'Rajbari', true),
('outside_dhaka', 'Dhaka', 'Shariatpur', true);

-- Chattogram Division (11 districts)
INSERT INTO delivery_zones (zone_type, division, district, is_active) VALUES
('outside_dhaka', 'Chattogram', 'Chattogram', true),
('outside_dhaka', 'Chattogram', 'Coxs Bazar', true),
('outside_dhaka', 'Chattogram', 'Comilla', true),
('outside_dhaka', 'Chattogram', 'Feni', true),
('outside_dhaka', 'Chattogram', 'Brahmanbaria', true),
('outside_dhaka', 'Chattogram', 'Chandpur', true),
('outside_dhaka', 'Chattogram', 'Lakshmipur', true),
('outside_dhaka', 'Chattogram', 'Noakhali', true),
('outside_dhaka', 'Chattogram', 'Rangamati', true),
('outside_dhaka', 'Chattogram', 'Khagrachhari', true),
('outside_dhaka', 'Chattogram', 'Bandarban', true);

-- Rajshahi Division (8 districts)
INSERT INTO delivery_zones (zone_type, division, district, is_active) VALUES
('outside_dhaka', 'Rajshahi', 'Rajshahi', true),
('outside_dhaka', 'Rajshahi', 'Chapainawabganj', true),
('outside_dhaka', 'Rajshahi', 'Naogaon', true),
('outside_dhaka', 'Rajshahi', 'Natore', true),
('outside_dhaka', 'Rajshahi', 'Nawabganj', true),
('outside_dhaka', 'Rajshahi', 'Pabna', true),
('outside_dhaka', 'Rajshahi', 'Sirajganj', true),
('outside_dhaka', 'Rajshahi', 'Bogra', true);

-- Khulna Division (10 districts)
INSERT INTO delivery_zones (zone_type, division, district, is_active) VALUES
('outside_dhaka', 'Khulna', 'Khulna', true),
('outside_dhaka', 'Khulna', 'Bagerhat', true),
('outside_dhaka', 'Khulna', 'Satkhira', true),
('outside_dhaka', 'Khulna', 'Jessore', true),
('outside_dhaka', 'Khulna', 'Jhenaidah', true),
('outside_dhaka', 'Khulna', 'Magura', true),
('outside_dhaka', 'Khulna', 'Narail', true),
('outside_dhaka', 'Khulna', 'Chuadanga', true),
('outside_dhaka', 'Khulna', 'Kushtia', true),
('outside_dhaka', 'Khulna', 'Meherpur', true);

-- Barishal Division (6 districts)
INSERT INTO delivery_zones (zone_type, division, district, is_active) VALUES
('outside_dhaka', 'Barishal', 'Barishal', true),
('outside_dhaka', 'Barishal', 'Barguna', true),
('outside_dhaka', 'Barishal', 'Bhola', true),
('outside_dhaka', 'Barishal', 'Jhalokati', true),
('outside_dhaka', 'Barishal', 'Patuakhali', true),
('outside_dhaka', 'Barishal', 'Pirojpur', true);

-- Sylhet Division (4 districts)
INSERT INTO delivery_zones (zone_type, division, district, is_active) VALUES
('outside_dhaka', 'Sylhet', 'Sylhet', true),
('outside_dhaka', 'Sylhet', 'Habiganj', true),
('outside_dhaka', 'Sylhet', 'Moulvibazar', true),
('outside_dhaka', 'Sylhet', 'Sunamganj', true);

-- Rangpur Division (8 districts)
INSERT INTO delivery_zones (zone_type, division, district, is_active) VALUES
('outside_dhaka', 'Rangpur', 'Rangpur', true),
('outside_dhaka', 'Rangpur', 'Dinajpur', true),
('outside_dhaka', 'Rangpur', 'Gaibandha', true),
('outside_dhaka', 'Rangpur', 'Kurigram', true),
('outside_dhaka', 'Rangpur', 'Lalmonirhat', true),
('outside_dhaka', 'Rangpur', 'Nilphamari', true),
('outside_dhaka', 'Rangpur', 'Panchagarh', true),
('outside_dhaka', 'Rangpur', 'Thakurgaon', true);

-- Mymensingh Division (4 districts)
INSERT INTO delivery_zones (zone_type, division, district, is_active) VALUES
('outside_dhaka', 'Mymensingh', 'Mymensingh', true),
('outside_dhaka', 'Mymensingh', 'Jamalpur', true),
('outside_dhaka', 'Mymensingh', 'Netrokona', true),
('outside_dhaka', 'Mymensingh', 'Sherpur', true);