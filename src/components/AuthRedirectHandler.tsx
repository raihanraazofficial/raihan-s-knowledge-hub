import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export const AuthRedirectHandler = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Check if the URL hash contains recovery tokens
    const hash = window.location.hash;
    if (hash) {
      const hashParams = new URLSearchParams(hash.substring(1));
      const type = hashParams.get('type');
      const accessToken = hashParams.get('access_token');
      
      // If this is a password recovery link and we're not already on the reset-password page
      if (type === 'recovery' && accessToken && location.pathname !== '/reset-password') {
        // Navigate to reset-password page with the hash preserved
        navigate(`/reset-password${hash}`, { replace: true });
      }
    }
  }, [navigate, location.pathname]);

  return null;
};
