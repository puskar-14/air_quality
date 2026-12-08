import React, { createContext, useContext, useState, useEffect } from 'react';
import { getSupportedCities } from '../api/client';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [selectedCity, setSelectedCity] = useState('Kharagpur');
  const [selectedState, setSelectedState] = useState('All States');
  const [cities, setCities] = useState([
    { id: 1, name: 'Kharagpur', state: 'West Bengal', lat: 22.3350, lon: 87.3150, current_aqi: 112 },
    { id: 2, name: 'Kolkata', state: 'West Bengal', lat: 22.5726, lon: 88.3639, current_aqi: 135 },
    { id: 3, name: 'Delhi', state: 'Delhi', lat: 28.6139, lon: 77.2090, current_aqi: 224 }
  ]);
  const [userRole, setUserRole] = useState('citizen'); // citizen, researcher, admin
  const [lastRefreshed, setLastRefreshed] = useState(new Date());

  useEffect(() => {
    getSupportedCities()
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setCities(res.data);
        }
      })
      .catch((err) => console.log('Using default cities list', err));
  }, []);

  const triggerRefresh = () => {
    setLastRefreshed(new Date());
  };

  // Derive unique states from cities
  const states = ['All States', ...Array.from(new Set(cities.map((c) => c.state).filter(Boolean))).sort()];

  // Filter cities by active state
  const filteredCities = selectedState === 'All States' 
    ? cities 
    : cities.filter((c) => c.state?.toLowerCase() === selectedState.toLowerCase());

  const selectOrAddCity = (cityObj) => {
    if (!cityObj || !cityObj.name) return;
    setCities((prev) => {
      const exists = prev.some((c) => c.name.toLowerCase() === cityObj.name.toLowerCase());
      if (exists) return prev;
      return [
        ...prev,
        {
          id: prev.length + 1,
          name: cityObj.name,
          state: cityObj.state || '',
          lat: cityObj.lat,
          lon: cityObj.lon,
          current_aqi: cityObj.aqi || 100
        }
      ];
    });
    if (cityObj.state) {
      setSelectedState(cityObj.state);
    }
    setSelectedCity(cityObj.name);
    triggerRefresh();
  };

  return (
    <AppContext.Provider
      value={{
        selectedCity,
        setSelectedCity,
        selectedState,
        setSelectedState,
        states,
        cities,
        filteredCities,
        setCities,
        selectOrAddCity,
        userRole,
        setUserRole,
        lastRefreshed,
        triggerRefresh,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
