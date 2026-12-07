import React, { createContext, useContext, useState, useCallback } from 'react';
import {
  INITIAL_BOOKINGS,
  INITIAL_CANCELLATIONS,
  INITIAL_REFUNDS,
  INITIAL_RESCHEDULES,
  INITIAL_BUSES,
  INITIAL_BUS_TYPES,
  INITIAL_AMENITIES,
  INITIAL_ROUTES,
  INITIAL_STATIONS,
  INITIAL_POINTS,
  INITIAL_SCHEDULES,
  INITIAL_OPERATORS,
  INITIAL_DRIVERS,
  INITIAL_CONDUCTORS,
  INITIAL_USERS,
  INITIAL_COUPONS,
  INITIAL_PRICING,
  INITIAL_FARE_RULES,
  INITIAL_PRICE_HISTORY,
  INITIAL_SETTINGS,
  INITIAL_NOTIFICATIONS,
} from '../data/adminMockData';

const AdminDataContext = createContext(null);

export function AdminDataProvider({ children }) {
  const [bookings, setBookings] = useState(INITIAL_BOOKINGS);
  const [cancellations, setCancellations] = useState(INITIAL_CANCELLATIONS);
  const [refunds, setRefunds] = useState(INITIAL_REFUNDS);
  const [reschedules, setReschedules] = useState(INITIAL_RESCHEDULES);
  const [buses, setBuses] = useState(INITIAL_BUSES);
  const [busTypes, setBusTypes] = useState(INITIAL_BUS_TYPES);
  const [amenities, setAmenities] = useState(INITIAL_AMENITIES);
  const [routes, setRoutes] = useState(INITIAL_ROUTES);
  const [stations, setStations] = useState(INITIAL_STATIONS);
  const [points, setPoints] = useState(INITIAL_POINTS);
  const [schedules, setSchedules] = useState(INITIAL_SCHEDULES);
  const [operators, setOperators] = useState(INITIAL_OPERATORS);
  const [drivers, setDrivers] = useState(INITIAL_DRIVERS);
  const [conductors, setConductors] = useState(INITIAL_CONDUCTORS);
  const [users, setUsers] = useState(INITIAL_USERS);
  const [coupons, setCoupons] = useState(INITIAL_COUPONS);
  const [pricing, setPricing] = useState(INITIAL_PRICING);
  const [fareRules, setFareRules] = useState(INITIAL_FARE_RULES);
  const [priceHistory, setPriceHistory] = useState(INITIAL_PRICE_HISTORY);
  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message) => {
    setToast(message);
    setTimeout(() => setToast(null), 3200);
  }, []);

  return (
    <AdminDataContext.Provider
      value={{
        bookings,
        setBookings,
        cancellations,
        setCancellations,
        refunds,
        setRefunds,
        reschedules,
        setReschedules,
        buses,
        setBuses,
        busTypes,
        setBusTypes,
        amenities,
        setAmenities,
        routes,
        setRoutes,
        stations,
        setStations,
        points,
        setPoints,
        schedules,
        setSchedules,
        operators,
        setOperators,
        drivers,
        setDrivers,
        conductors,
        setConductors,
        users,
        setUsers,
        coupons,
        setCoupons,
        pricing,
        setPricing,
        fareRules,
        setFareRules,
        priceHistory,
        setPriceHistory,
        settings,
        setSettings,
        notifications,
        setNotifications,
        toast,
        notify,
      }}
    >
      {children}
    </AdminDataContext.Provider>
  );
}

export function useAdminData() {
  return useContext(AdminDataContext);
}
