-- Create publications table
CREATE TABLE public.publications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  authors TEXT[] NOT NULL,
  abstract TEXT,
  publication_type TEXT DEFAULT 'journal' CHECK (publication_type IN ('journal', 'conference', 'book_chapter', 'thesis', 'preprint')),
  journal_name TEXT,
  conference_name TEXT,
  volume TEXT,
  issue TEXT,
  pages TEXT,
  year INTEGER NOT NULL,
  month INTEGER,
  doi TEXT,
  pdf_url TEXT,
  external_url TEXT,
  keywords TEXT[] DEFAULT '{}',
  citation_count INTEGER DEFAULT 0,
  is_featured BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.publications ENABLE ROW LEVEL SECURITY;

-- Public read access
CREATE POLICY "Publications are viewable by everyone" 
ON public.publications FOR SELECT USING (true);

-- Only admins can manage
CREATE POLICY "Admins can manage publications" 
ON public.publications FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Add trigger for updated_at
CREATE TRIGGER update_publications_updated_at
  BEFORE UPDATE ON public.publications
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Create indexes
CREATE INDEX idx_publications_year ON public.publications(year DESC);
CREATE INDEX idx_publications_type ON public.publications(publication_type);
CREATE INDEX idx_publications_keywords ON public.publications USING GIN(keywords);

-- Insert sample publications
INSERT INTO public.publications (title, slug, authors, abstract, publication_type, journal_name, volume, issue, pages, year, month, doi, keywords, citation_count, is_featured) VALUES
('Deep Learning-Based Load Forecasting for Smart Grids: A Comprehensive Review', 
'dl-load-forecasting-review', 
ARRAY['Raihan Raaz', 'Dr. Ahmed Khan', 'Prof. Sarah Miller'],
'This paper presents a comprehensive review of deep learning techniques applied to electrical load forecasting in smart grid environments. We analyze various neural network architectures including LSTM, GRU, CNN, and transformer-based models, comparing their performance across multiple datasets. The review covers data preprocessing techniques, feature engineering methods, and evaluation metrics commonly used in the field. Our analysis reveals that hybrid models combining multiple architectures tend to outperform single-architecture approaches, particularly for long-term forecasting horizons.',
'journal', 'IEEE Transactions on Smart Grid', '15', '3', '1245-1267', 2024, 3, '10.1109/TSG.2024.1234567', 
ARRAY['Deep Learning', 'Load Forecasting', 'Smart Grid', 'LSTM', 'Neural Networks'], 12, true),

('Real-Time Fault Detection in Power Distribution Networks Using Convolutional Neural Networks',
'cnn-fault-detection',
ARRAY['Raihan Raaz', 'Dr. Mohammad Hassan'],
'This paper proposes a novel convolutional neural network (CNN) architecture for real-time fault detection and classification in power distribution networks. The proposed method processes voltage and current waveform data to identify ten different types of faults with 98.5% accuracy. We demonstrate the model''s effectiveness using both simulated IEEE test systems and real-world utility data from Bangladesh Power Development Board.',
'conference', NULL, NULL, NULL, '1-6', 2023, 11, '10.1109/POWERCON.2023.9876543',
ARRAY['Fault Detection', 'CNN', 'Power Systems', 'Distribution Networks'], 8, true),

('Optimal Placement of Electric Vehicle Charging Stations Using Multi-Objective Genetic Algorithm',
'ev-charging-genetic-algorithm',
ARRAY['Raihan Raaz', 'Dr. Fatima Rahman', 'Dr. James Wilson'],
'This study presents a multi-objective optimization framework for the strategic placement of electric vehicle (EV) charging stations in urban areas. The proposed genetic algorithm considers multiple objectives including minimizing total installation cost, maximizing coverage area, and minimizing grid impact. Case studies conducted for Dhaka city demonstrate the effectiveness of the approach in balancing competing objectives.',
'journal', 'Applied Energy', '342', NULL, '121089', 2023, 7, '10.1016/j.apenergy.2023.121089',
ARRAY['Electric Vehicles', 'Optimization', 'Genetic Algorithm', 'Charging Infrastructure'], 15, true),

('Machine Learning Approaches for Solar Irradiance Prediction: A Comparative Study',
'ml-solar-prediction',
ARRAY['Raihan Raaz', 'Dr. Ahmed Khan'],
'Accurate solar irradiance prediction is crucial for efficient solar energy integration into power grids. This paper compares various machine learning approaches including Random Forest, Support Vector Machines, and ensemble methods for day-ahead solar irradiance forecasting. Experiments conducted using meteorological data from Bangladesh demonstrate that gradient boosting methods achieve the best performance.',
'conference', NULL, NULL, NULL, '234-239', 2023, 5, '10.1109/ICECE.2023.5678901',
ARRAY['Solar Energy', 'Machine Learning', 'Forecasting', 'Renewable Energy'], 6, false),

('Power Quality Analysis and Harmonic Mitigation in Industrial Distribution Systems',
'power-quality-harmonics',
ARRAY['Raihan Raaz', 'Prof. Kamal Hossain', 'Dr. Lisa Chen'],
'This paper investigates power quality issues in industrial distribution systems with high penetration of nonlinear loads. We propose an active filter design based on instantaneous reactive power theory for harmonic mitigation. Field measurements and simulation results validate the effectiveness of the proposed solution in reducing total harmonic distortion below IEEE 519 limits.',
'journal', 'International Journal of Electrical Power & Energy Systems', '145', NULL, '108632', 2023, 2, '10.1016/j.ijepes.2022.108632',
ARRAY['Power Quality', 'Harmonics', 'Active Filters', 'Industrial Systems'], 21, false);