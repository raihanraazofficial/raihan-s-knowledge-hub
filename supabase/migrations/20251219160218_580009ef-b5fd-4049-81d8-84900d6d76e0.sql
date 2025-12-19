-- Create projects table
CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  content TEXT,
  featured_image TEXT,
  tags TEXT[] DEFAULT '{}',
  category TEXT,
  status TEXT DEFAULT 'completed' CHECK (status IN ('ongoing', 'completed', 'archived')),
  external_link TEXT,
  github_link TEXT,
  start_date DATE,
  end_date DATE,
  is_featured BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- Public read access for projects
CREATE POLICY "Projects are viewable by everyone" 
ON public.projects FOR SELECT USING (true);

-- Only admins can manage projects
CREATE POLICY "Admins can manage projects" 
ON public.projects FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Add trigger for updated_at
CREATE TRIGGER update_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Create index for faster filtering
CREATE INDEX idx_projects_category ON public.projects(category);
CREATE INDEX idx_projects_status ON public.projects(status);
CREATE INDEX idx_projects_tags ON public.projects USING GIN(tags);

-- Insert sample projects
INSERT INTO public.projects (title, slug, description, content, tags, category, status, is_featured, start_date, end_date) VALUES
('AI-Based Load Forecasting System', 'ai-load-forecasting', 'Developed a machine learning model for accurate electrical load prediction using LSTM networks.', 'This project focuses on developing an advanced load forecasting system using Long Short-Term Memory (LSTM) neural networks. The system analyzes historical load data, weather patterns, and seasonal variations to predict future electricity demand with high accuracy.

Key features include:
- Real-time data processing pipeline
- Multiple forecasting horizons (hourly, daily, weekly)
- Integration with smart grid systems
- Dashboard for visualization and monitoring

The model achieved 95% accuracy on test data and has been validated on real-world utility datasets.', 
ARRAY['AI', 'Machine Learning', 'LSTM', 'Power Systems'], 'AI/ML', 'completed', true, '2023-01-15', '2023-08-20'),

('Smart Grid Fault Detection', 'smart-grid-fault-detection', 'Real-time fault detection system for smart grids using deep learning and sensor data.', 'A comprehensive fault detection and classification system for modern smart grids. This project leverages deep learning techniques to identify and classify various types of faults in electrical distribution networks.

The system uses:
- Convolutional Neural Networks for pattern recognition
- Real-time sensor data processing
- Automatic alert generation
- Historical fault analysis

Implemented and tested on IEEE standard test systems with 98% detection accuracy.', 
ARRAY['Deep Learning', 'Smart Grid', 'Fault Detection', 'CNN'], 'Power Systems', 'completed', true, '2022-06-01', '2023-02-28'),

('Renewable Energy Integration Analysis', 'renewable-energy-integration', 'Analysis and optimization of renewable energy sources integration into existing power grids.', 'This research project analyzes the challenges and opportunities of integrating renewable energy sources (solar and wind) into traditional power grids in Bangladesh.

Research areas covered:
- Grid stability analysis
- Energy storage optimization
- Cost-benefit analysis
- Policy recommendations

The project provides actionable insights for policymakers and utility companies.', 
ARRAY['Renewable Energy', 'Solar', 'Wind', 'Grid Integration'], 'Power Systems', 'completed', false, '2023-03-01', '2023-11-30'),

('Power Quality Monitoring IoT System', 'power-quality-iot', 'IoT-based system for continuous power quality monitoring and analysis.', 'An Internet of Things (IoT) based solution for monitoring power quality parameters in real-time. The system uses custom-designed sensors and cloud-based analytics.

Components:
- Custom PCB design for data acquisition
- ESP32-based sensor nodes
- Cloud dashboard for monitoring
- Mobile app for alerts

Currently deployed at multiple locations for testing.', 
ARRAY['IoT', 'Power Quality', 'ESP32', 'Cloud'], 'IoT', 'ongoing', true, '2024-01-01', NULL),

('EV Charging Station Optimization', 'ev-charging-optimization', 'Optimization algorithm for electric vehicle charging station placement and scheduling.', 'Developing optimization algorithms for strategic placement and load scheduling of electric vehicle charging stations.

The project uses:
- Genetic algorithms for location optimization
- Reinforcement learning for dynamic scheduling
- Traffic pattern analysis
- Grid capacity assessment

Aims to support Bangladesh transition to electric mobility.', 
ARRAY['Electric Vehicles', 'Optimization', 'Genetic Algorithm', 'RL'], 'AI/ML', 'ongoing', false, '2024-02-15', NULL);