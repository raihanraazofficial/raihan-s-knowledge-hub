-- Function to update students_count when enrollments change
CREATE OR REPLACE FUNCTION public.update_course_students_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    UPDATE public.courses
    SET students_count = (
      SELECT COUNT(*) FROM public.enrollments 
      WHERE course_id = NEW.course_id AND status = 'active'
    )
    WHERE id = NEW.course_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.courses
    SET students_count = (
      SELECT COUNT(*) FROM public.enrollments 
      WHERE course_id = OLD.course_id AND status = 'active'
    )
    WHERE id = OLD.course_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger for enrollments
DROP TRIGGER IF EXISTS update_students_count_trigger ON public.enrollments;
CREATE TRIGGER update_students_count_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.enrollments
FOR EACH ROW
EXECUTE FUNCTION public.update_course_students_count();

-- Function to update course rating when reviews change
CREATE OR REPLACE FUNCTION public.update_course_rating()
RETURNS TRIGGER AS $$
DECLARE
  avg_rating NUMERIC;
  target_course_id UUID;
BEGIN
  IF TG_OP = 'DELETE' THEN
    target_course_id := OLD.course_id;
  ELSE
    target_course_id := NEW.course_id;
  END IF;

  SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0) INTO avg_rating
  FROM public.course_reviews
  WHERE course_id = target_course_id AND is_approved = true;

  UPDATE public.courses
  SET rating = avg_rating
  WHERE id = target_course_id;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger for course reviews
DROP TRIGGER IF EXISTS update_course_rating_trigger ON public.course_reviews;
CREATE TRIGGER update_course_rating_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.course_reviews
FOR EACH ROW
EXECUTE FUNCTION public.update_course_rating();