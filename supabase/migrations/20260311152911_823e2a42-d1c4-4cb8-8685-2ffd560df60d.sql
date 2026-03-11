
-- Seed experiences
INSERT INTO profile_experiences (title, organization, period, description, responsibilities, is_current, order_index) VALUES
('Research Assistant', 'BRAC University', 'July 2025 - Present', 'Conducting research on power systems and renewable energy. Working with advanced simulation tools and data analysis.', ARRAY['Conducting research on power systems and renewable energy integration','Working with advanced simulation tools for power system analysis','Collaborating with faculty on research publications and projects'], true, 1),
('Instructor', '8-Weeks Skill Development Program in Advanced Power System Analysis using DIgSILENT PowerFactory', '2025 - Present', 'Teaching Advanced Power System Analysis using DIgSILENT PowerFactory. Empowering students with industry-standard simulation tools.', ARRAY['Teaching Advanced Power System Analysis using DIgSILENT PowerFactory','Developing course materials and hands-on exercises','Empowering students with industry-standard simulation tools'], true, 2),
('Research Associate', 'Institute of Water Modelling (IWM)', 'April 2025 - July 2025', 'TARERAP Project under SREDA financed by World Bank - Technical Assistance for Renewable Energy Resource Assessment and Power Sector Planning in Bangladesh.', ARRAY['TARERAP Project under SREDA financed by World Bank','Technical Assistance for Renewable Energy Resource Assessment','Power Sector Planning in Bangladesh - data analysis and modeling'], false, 3),
('Research Assistant', 'American International University-Bangladesh (AIUB)', 'July 2024 - January 2025', 'Research under Dr. Shameem Ahmad (now Associate Professor at BRAC University). Focus on AI/ML applications in power systems.', ARRAY['Research under Dr. Shameem Ahmad (now Associate Professor at BRAC University)','AI/ML applications in power systems optimization','Published research papers on deep learning applications'], false, 4),
('Engineer Intern', 'Dhaka Electric Supply Company (DESCO)', 'May 2023 - June 2023', 'Practical experience in power distribution systems, grid operations, and electrical engineering applications.', ARRAY['Practical experience in power distribution systems','Grid operations and maintenance procedures','Electrical engineering applications in real-world scenarios'], false, 5);

-- Seed education
INSERT INTO profile_education (degree, institution, period, cgpa, description, order_index) VALUES
('Master of Science (M.Sc.) in Electrical and Electronic Engineering', 'American International University-Bangladesh (AIUB)', 'Sep 2023 - Jun 2025', '3.97/4.00', 'Specialized in Power Systems and AI/ML applications in electrical engineering.', 1),
('Bachelor of Science (B.Sc.) in Electrical and Electronic Engineering', 'American International University-Bangladesh (AIUB)', 'Sep 2019 - May 2023', '3.98/4.00', 'Graduated Summa Cum Laude (Gold Medal) with Highest Distinction. Dean''s List Honors for Academic Excellence. Best Capstone Project Award for Deep Learning Based ATM-Booth Security System.', 2),
('Higher Secondary Certificate (HSC) - Science', 'Milestone College', 'Jun 2016 - Apr 2018', '4.75/5.00', 'Completed higher secondary education with distinction in Science group.', 3),
('Secondary School Certificate (SSC) - Science', 'Sonagazi Md. Saber Model Pilot High School', 'Jan 2011 - Mar 2016', '5.00/5.00', 'Achieved Golden GPA 5.00 with highest distinction.', 4);

-- Seed awards
INSERT INTO profile_awards (title, organization, description, year, order_index) VALUES
('Dean''s List Honors', 'AIUB', 'For Academic Excellence in EEE program', '2023', 1),
('Dean''s Award - Best Capstone Project', 'AIUB', 'Deep Learning Based ATM-Booth Security System', '2023', 2),
('Summa-Cum Laude (Gold Medalist)', 'AIUB', 'Highest Distinction for High CGPA', '2023', 3);

-- Seed skills
INSERT INTO profile_skills (name, category, proficiency_level, order_index) VALUES
('DIgSILENT PowerFactory', 'Power System Tools', 95, 1),
('PSCAD', 'Power System Tools', 95, 2),
('ETAP', 'Power System Tools', 95, 3),
('Simulink', 'Power System Tools', 95, 4),
('PSpice', 'Power System Tools', 95, 5),
('Python', 'Programming & AI/ML', 90, 6),
('TensorFlow', 'Programming & AI/ML', 90, 7),
('PyTorch', 'Programming & AI/ML', 90, 8),
('MATLAB', 'Programming & AI/ML', 90, 9),
('Scikit-learn', 'Programming & AI/ML', 90, 10),
('Keras', 'Programming & AI/ML', 90, 11),
('Routing & Switching', 'Networking (CCNA)', 85, 12),
('Network Security', 'Networking (CCNA)', 85, 13),
('TCP/IP', 'Networking (CCNA)', 85, 14),
('Cisco IOS', 'Networking (CCNA)', 85, 15),
('PLC Programming', 'Other Skills', 88, 16),
('SCADA', 'Other Skills', 88, 17),
('Research Writing', 'Other Skills', 88, 18),
('LaTeX', 'Other Skills', 88, 19),
('Git', 'Other Skills', 88, 20),
('Data Analysis', 'Other Skills', 88, 21);

-- Seed certifications
INSERT INTO profile_certifications (title, organization, year, order_index) VALUES
('CCNA: Introduction to Networks', 'Cisco', '2024', 1),
('CCNA: Switching, Routing, and Wireless Essentials', 'Cisco', '2024', 2),
('CCNA: Enterprise Networking, Security, and Automation', 'Cisco', '2024', 3),
('PSCAD Power System Simulation', 'Manitoba Hydro', '2024', 4),
('Research Methodology', 'AIUB', '2024', 5),
('DIgSILENT PowerFactory', 'Professional Training', '2024', 6);

-- Seed research areas
INSERT INTO profile_research_areas (title, description, icon, order_index) VALUES
('Power Systems', 'Advanced power system analysis using DIgSILENT PowerFactory, PSCAD, and ETAP. Focus on smart grid technologies, load flow analysis, and system optimization.', 'zap', 1),
('Deep Learning & AI', 'Application of deep learning techniques including CNNs, RNNs, and neural networks for security systems, energy forecasting, and fault detection.', 'brain', 2),
('Machine Learning', 'Development of predictive models for energy systems, ATM security using ML/DL, and optimization algorithms for engineering applications.', 'cpu', 3),
('Education & Training', 'Instructor for DIgSILENT PowerFactory skill development programs. Creating accessible educational content for EEE and AI concepts.', 'book-open', 4);

-- Seed research interests
INSERT INTO profile_research_interests (name, order_index) VALUES
('Power System Analysis & Optimization', 1),
('Deep Learning & Neural Networks', 2),
('Smart Grid Technologies', 3),
('Renewable Energy Integration', 4),
('Machine Learning for Energy Forecasting', 5),
('ATM Security Systems', 6);

-- Seed teaching
INSERT INTO profile_teaching (title, program, tool, description, is_current, order_index) VALUES
('Instructor', '8-Weeks Skill Development Program in Advanced Power System Analysis using DIgSILENT PowerFactory', 'DIgSILENT PowerFactory', 'Teaching advanced power system analysis techniques using industry-standard simulation software.', true, 1);
