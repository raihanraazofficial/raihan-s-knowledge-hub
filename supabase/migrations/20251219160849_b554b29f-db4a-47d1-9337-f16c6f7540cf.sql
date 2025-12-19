-- Create blog categories table
CREATE TABLE public.blog_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create blog tags table
CREATE TABLE public.blog_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create blog series table
CREATE TABLE public.blog_series (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create blog posts table
CREATE TABLE public.blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT,
  content TEXT NOT NULL,
  featured_image TEXT,
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  category_id UUID REFERENCES public.blog_categories(id) ON DELETE SET NULL,
  series_id UUID REFERENCES public.blog_series(id) ON DELETE SET NULL,
  series_order INTEGER,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'scheduled', 'archived')),
  published_at TIMESTAMPTZ,
  scheduled_at TIMESTAMPTZ,
  meta_title TEXT,
  meta_description TEXT,
  reading_time INTEGER DEFAULT 5,
  view_count INTEGER DEFAULT 0,
  is_featured BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create blog post tags junction table
CREATE TABLE public.blog_post_tags (
  post_id UUID REFERENCES public.blog_posts(id) ON DELETE CASCADE,
  tag_id UUID REFERENCES public.blog_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, tag_id)
);

-- Create blog comments table
CREATE TABLE public.blog_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES public.blog_posts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  author_email TEXT,
  content TEXT NOT NULL,
  parent_id UUID REFERENCES public.blog_comments(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'spam')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.blog_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_series ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_post_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_comments ENABLE ROW LEVEL SECURITY;

-- Public read policies for published content
CREATE POLICY "Categories are viewable by everyone" ON public.blog_categories FOR SELECT USING (true);
CREATE POLICY "Tags are viewable by everyone" ON public.blog_tags FOR SELECT USING (true);
CREATE POLICY "Series are viewable by everyone" ON public.blog_series FOR SELECT USING (true);
CREATE POLICY "Published posts are viewable by everyone" ON public.blog_posts FOR SELECT USING (status = 'published' OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));
CREATE POLICY "Post tags are viewable by everyone" ON public.blog_post_tags FOR SELECT USING (true);
CREATE POLICY "Approved comments are viewable by everyone" ON public.blog_comments FOR SELECT USING (status = 'approved' OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));

-- Comment creation policy
CREATE POLICY "Anyone can create comments" ON public.blog_comments FOR INSERT WITH CHECK (true);

-- Admin/Moderator management policies
CREATE POLICY "Admins can manage categories" ON public.blog_categories FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage tags" ON public.blog_tags FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage series" ON public.blog_series FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage posts" ON public.blog_posts FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage post_tags" ON public.blog_post_tags FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage comments" ON public.blog_comments FOR ALL USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));

-- Triggers for updated_at
CREATE TRIGGER update_blog_posts_updated_at BEFORE UPDATE ON public.blog_posts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_blog_comments_updated_at BEFORE UPDATE ON public.blog_comments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Indexes
CREATE INDEX idx_blog_posts_status ON public.blog_posts(status);
CREATE INDEX idx_blog_posts_category ON public.blog_posts(category_id);
CREATE INDEX idx_blog_posts_series ON public.blog_posts(series_id);
CREATE INDEX idx_blog_posts_published_at ON public.blog_posts(published_at DESC);
CREATE INDEX idx_blog_comments_post ON public.blog_comments(post_id);
CREATE INDEX idx_blog_comments_status ON public.blog_comments(status);

-- Insert sample data
INSERT INTO public.blog_categories (name, slug, description) VALUES
('Artificial Intelligence', 'artificial-intelligence', 'Articles about AI and machine learning'),
('Power Systems', 'power-systems', 'Topics related to electrical power systems'),
('Tutorials', 'tutorials', 'Step-by-step guides and tutorials'),
('Research', 'research', 'Research insights and findings'),
('Career', 'career', 'Career advice and professional development');

INSERT INTO public.blog_tags (name, slug) VALUES
('Python', 'python'),
('Machine Learning', 'machine-learning'),
('Deep Learning', 'deep-learning'),
('TensorFlow', 'tensorflow'),
('MATLAB', 'matlab'),
('Power Grid', 'power-grid'),
('Renewable Energy', 'renewable-energy'),
('Smart Grid', 'smart-grid'),
('Data Science', 'data-science'),
('Neural Networks', 'neural-networks');

INSERT INTO public.blog_series (name, slug, description) VALUES
('Python for Engineers', 'python-for-engineers', 'Complete Python programming course for electrical engineers'),
('ML Fundamentals', 'ml-fundamentals', 'Introduction to machine learning concepts and applications');

INSERT INTO public.blog_posts (title, slug, excerpt, content, category_id, status, published_at, reading_time, is_featured) VALUES
('Getting Started with Python for Electrical Engineers', 'python-for-electrical-engineers', 
'Learn how Python can revolutionize your approach to electrical engineering problems.',
'Python has become an essential tool for modern electrical engineers. In this comprehensive guide, we will explore how Python can be used for circuit analysis, signal processing, and power system simulations.

## Why Python?

Python offers several advantages for electrical engineers:

1. **Easy to Learn**: Python has a gentle learning curve, making it accessible even for beginners.
2. **Rich Ecosystem**: Libraries like NumPy, SciPy, and Matplotlib provide powerful tools for numerical computing and visualization.
3. **Community Support**: A large community means extensive documentation and help when needed.

## Setting Up Your Environment

First, install Python from the official website. Then, install the essential libraries:

```python
pip install numpy scipy matplotlib pandas
```

## Basic Circuit Analysis

Let us start with a simple example - calculating the impedance of an RLC circuit:

```python
import numpy as np

def calculate_impedance(R, L, C, f):
    omega = 2 * np.pi * f
    X_L = omega * L
    X_C = 1 / (omega * C)
    Z = np.sqrt(R**2 + (X_L - X_C)**2)
    return Z

# Example usage
R, L, C = 100, 0.01, 1e-6
f = 1000
Z = calculate_impedance(R, L, C, f)
print(f"Impedance at {f} Hz: {Z:.2f} ohms")
```

This is just the beginning of what you can achieve with Python in electrical engineering.',
(SELECT id FROM public.blog_categories WHERE slug = 'tutorials'), 'published', now() - interval '5 days', 8, true),

('Understanding LSTM Networks for Load Forecasting', 'lstm-load-forecasting',
'Deep dive into Long Short-Term Memory networks and their application in electrical load prediction.',
'Long Short-Term Memory (LSTM) networks have revolutionized time series forecasting, including electrical load prediction. In this article, we explore the architecture and implementation of LSTMs for power system applications.

## What are LSTMs?

LSTMs are a special kind of recurrent neural network (RNN) capable of learning long-term dependencies. They were introduced by Hochreiter and Schmidhuber in 1997.

## Architecture Overview

The key components of an LSTM cell include:

- **Forget Gate**: Decides what information to discard
- **Input Gate**: Determines which values to update
- **Cell State**: The memory of the network
- **Output Gate**: Controls the output based on cell state

## Implementation for Load Forecasting

Here is a basic implementation using TensorFlow:

```python
import tensorflow as tf
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import LSTM, Dense, Dropout

def create_lstm_model(input_shape):
    model = Sequential([
        LSTM(100, return_sequences=True, input_shape=input_shape),
        Dropout(0.2),
        LSTM(50, return_sequences=False),
        Dropout(0.2),
        Dense(25, activation="relu"),
        Dense(1)
    ])
    model.compile(optimizer="adam", loss="mse")
    return model
```

## Results and Applications

Our experiments on real-world utility data show that LSTM models can achieve prediction accuracy of over 95% for day-ahead load forecasting.',
(SELECT id FROM public.blog_categories WHERE slug = 'artificial-intelligence'), 'published', now() - interval '3 days', 12, true),

('Introduction to Smart Grid Technologies', 'smart-grid-technologies',
'An overview of smart grid concepts and their impact on modern power systems.',
'Smart grids represent the next generation of electrical power systems, integrating digital technology with the traditional power grid infrastructure.

## What is a Smart Grid?

A smart grid uses digital communications technology to detect and react to local changes in usage. Key features include:

- Two-way communication between utilities and consumers
- Automated monitoring and control
- Integration of renewable energy sources
- Advanced metering infrastructure (AMI)

## Benefits of Smart Grids

### For Utilities
- Improved reliability and efficiency
- Better load management
- Reduced operational costs
- Faster outage detection and restoration

### For Consumers
- Real-time energy usage information
- Time-of-use pricing options
- Better power quality
- Integration with home automation

## Challenges in Implementation

Despite the benefits, smart grid deployment faces several challenges:

1. High initial investment costs
2. Cybersecurity concerns
3. Regulatory and policy issues
4. Consumer privacy concerns

## Future Outlook

The smart grid market is expected to grow significantly in the coming years, driven by increasing electricity demand and the need for grid modernization.',
(SELECT id FROM public.blog_categories WHERE slug = 'power-systems'), 'published', now() - interval '1 day', 10, false);