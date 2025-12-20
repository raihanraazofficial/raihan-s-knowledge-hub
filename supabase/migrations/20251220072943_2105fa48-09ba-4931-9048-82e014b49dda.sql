-- Create delivery zones table for Inside/Outside Dhaka with sub-areas
CREATE TABLE public.delivery_zones (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  zone_type TEXT NOT NULL CHECK (zone_type IN ('inside_dhaka', 'outside_dhaka')),
  division TEXT,
  district TEXT,
  upazila TEXT,
  union_name TEXT,
  area_name TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create courier services table
CREATE TABLE public.courier_services (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  is_active BOOLEAN DEFAULT true,
  supports_inside_dhaka BOOLEAN DEFAULT true,
  supports_outside_dhaka BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create shipping rates table based on zone, courier, and weight
CREATE TABLE public.shipping_rates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  courier_id UUID REFERENCES public.courier_services(id) ON DELETE CASCADE,
  zone_type TEXT NOT NULL CHECK (zone_type IN ('inside_dhaka', 'outside_dhaka')),
  min_weight_kg NUMERIC(10,3) DEFAULT 0,
  max_weight_kg NUMERIC(10,3) DEFAULT 999,
  base_rate NUMERIC(10,2) NOT NULL,
  per_kg_rate NUMERIC(10,2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.delivery_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courier_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_rates ENABLE ROW LEVEL SECURITY;

-- Public read access for all
CREATE POLICY "Anyone can view active delivery zones" ON public.delivery_zones FOR SELECT USING (is_active = true);
CREATE POLICY "Anyone can view active couriers" ON public.courier_services FOR SELECT USING (is_active = true);
CREATE POLICY "Anyone can view shipping rates" ON public.shipping_rates FOR SELECT USING (true);

-- Insert default courier services
INSERT INTO public.courier_services (name, code, supports_inside_dhaka, supports_outside_dhaka) VALUES
('Pathao', 'pathao', true, true),
('Steadfast', 'steadfast', true, true),
('RedX', 'redx', true, true),
('Paperfly', 'paperfly', true, true),
('Sundarban Courier', 'sundarban', true, true);

-- Insert Dhaka areas (Inside Dhaka)
INSERT INTO public.delivery_zones (zone_type, area_name) VALUES
('inside_dhaka', 'Mirpur'),
('inside_dhaka', 'Uttara'),
('inside_dhaka', 'Dhanmondi'),
('inside_dhaka', 'Gulshan'),
('inside_dhaka', 'Banani'),
('inside_dhaka', 'Mohammadpur'),
('inside_dhaka', 'Tejgaon'),
('inside_dhaka', 'Motijheel'),
('inside_dhaka', 'Badda'),
('inside_dhaka', 'Rampura'),
('inside_dhaka', 'Khilgaon'),
('inside_dhaka', 'Bashundhara'),
('inside_dhaka', 'Farmgate'),
('inside_dhaka', 'Shyamoli'),
('inside_dhaka', 'Mohakhali'),
('inside_dhaka', 'Azimpur'),
('inside_dhaka', 'Lalbagh'),
('inside_dhaka', 'Wari'),
('inside_dhaka', 'Jatrabari'),
('inside_dhaka', 'Demra'),
('inside_dhaka', 'Pallabi'),
('inside_dhaka', 'Kafrul'),
('inside_dhaka', 'Cantonment'),
('inside_dhaka', 'Khilkhet'),
('inside_dhaka', 'Baridhara'),
('inside_dhaka', 'Nikunja'),
('inside_dhaka', 'Shahbag'),
('inside_dhaka', 'Kawran Bazar'),
('inside_dhaka', 'Savar'),
('inside_dhaka', 'Tongi'),
('inside_dhaka', 'Gazipur'),
('inside_dhaka', 'Narayanganj');

-- Insert Outside Dhaka divisions and sample districts
INSERT INTO public.delivery_zones (zone_type, division, district) VALUES
-- Chattogram Division
('outside_dhaka', 'Chattogram', 'Chattogram'),
('outside_dhaka', 'Chattogram', 'Cox''s Bazar'),
('outside_dhaka', 'Chattogram', 'Comilla'),
('outside_dhaka', 'Chattogram', 'Brahmanbaria'),
('outside_dhaka', 'Chattogram', 'Chandpur'),
('outside_dhaka', 'Chattogram', 'Feni'),
('outside_dhaka', 'Chattogram', 'Khagrachhari'),
('outside_dhaka', 'Chattogram', 'Lakshmipur'),
('outside_dhaka', 'Chattogram', 'Noakhali'),
('outside_dhaka', 'Chattogram', 'Rangamati'),
('outside_dhaka', 'Chattogram', 'Bandarban'),
-- Rajshahi Division
('outside_dhaka', 'Rajshahi', 'Rajshahi'),
('outside_dhaka', 'Rajshahi', 'Bogra'),
('outside_dhaka', 'Rajshahi', 'Chapainawabganj'),
('outside_dhaka', 'Rajshahi', 'Joypurhat'),
('outside_dhaka', 'Rajshahi', 'Naogaon'),
('outside_dhaka', 'Rajshahi', 'Natore'),
('outside_dhaka', 'Rajshahi', 'Nawabganj'),
('outside_dhaka', 'Rajshahi', 'Pabna'),
('outside_dhaka', 'Rajshahi', 'Sirajganj'),
-- Khulna Division
('outside_dhaka', 'Khulna', 'Khulna'),
('outside_dhaka', 'Khulna', 'Bagerhat'),
('outside_dhaka', 'Khulna', 'Chuadanga'),
('outside_dhaka', 'Khulna', 'Jessore'),
('outside_dhaka', 'Khulna', 'Jhenaidah'),
('outside_dhaka', 'Khulna', 'Kushtia'),
('outside_dhaka', 'Khulna', 'Magura'),
('outside_dhaka', 'Khulna', 'Meherpur'),
('outside_dhaka', 'Khulna', 'Narail'),
('outside_dhaka', 'Khulna', 'Satkhira'),
-- Sylhet Division
('outside_dhaka', 'Sylhet', 'Sylhet'),
('outside_dhaka', 'Sylhet', 'Habiganj'),
('outside_dhaka', 'Sylhet', 'Moulvibazar'),
('outside_dhaka', 'Sylhet', 'Sunamganj'),
-- Rangpur Division
('outside_dhaka', 'Rangpur', 'Rangpur'),
('outside_dhaka', 'Rangpur', 'Dinajpur'),
('outside_dhaka', 'Rangpur', 'Gaibandha'),
('outside_dhaka', 'Rangpur', 'Kurigram'),
('outside_dhaka', 'Rangpur', 'Lalmonirhat'),
('outside_dhaka', 'Rangpur', 'Nilphamari'),
('outside_dhaka', 'Rangpur', 'Panchagarh'),
('outside_dhaka', 'Rangpur', 'Thakurgaon'),
-- Barisal Division
('outside_dhaka', 'Barisal', 'Barisal'),
('outside_dhaka', 'Barisal', 'Barguna'),
('outside_dhaka', 'Barisal', 'Bhola'),
('outside_dhaka', 'Barisal', 'Jhalokati'),
('outside_dhaka', 'Barisal', 'Patuakhali'),
('outside_dhaka', 'Barisal', 'Pirojpur'),
-- Mymensingh Division
('outside_dhaka', 'Mymensingh', 'Mymensingh'),
('outside_dhaka', 'Mymensingh', 'Jamalpur'),
('outside_dhaka', 'Mymensingh', 'Netrokona'),
('outside_dhaka', 'Mymensingh', 'Sherpur');

-- Insert default shipping rates
INSERT INTO public.shipping_rates (courier_id, zone_type, min_weight_kg, max_weight_kg, base_rate, per_kg_rate)
SELECT cs.id, 'inside_dhaka', 0, 1, 60, 20
FROM public.courier_services cs;

INSERT INTO public.shipping_rates (courier_id, zone_type, min_weight_kg, max_weight_kg, base_rate, per_kg_rate)
SELECT cs.id, 'inside_dhaka', 1, 5, 80, 25
FROM public.courier_services cs;

INSERT INTO public.shipping_rates (courier_id, zone_type, min_weight_kg, max_weight_kg, base_rate, per_kg_rate)
SELECT cs.id, 'inside_dhaka', 5, 999, 120, 30
FROM public.courier_services cs;

INSERT INTO public.shipping_rates (courier_id, zone_type, min_weight_kg, max_weight_kg, base_rate, per_kg_rate)
SELECT cs.id, 'outside_dhaka', 0, 1, 120, 40
FROM public.courier_services cs;

INSERT INTO public.shipping_rates (courier_id, zone_type, min_weight_kg, max_weight_kg, base_rate, per_kg_rate)
SELECT cs.id, 'outside_dhaka', 1, 5, 150, 50
FROM public.courier_services cs;

INSERT INTO public.shipping_rates (courier_id, zone_type, min_weight_kg, max_weight_kg, base_rate, per_kg_rate)
SELECT cs.id, 'outside_dhaka', 5, 999, 200, 60
FROM public.courier_services cs;