import { useState, createContext, useContext } from 'react';

const HargaFormatContext = createContext();

export const HargaFormatProvider = ({ children, initialFormat = '000.000' }) => {
  const [format, setFormat] = useState(initialFormat);

  return (
    <HargaFormatContext.Provider value={{ format, setFormat }}>
      {children}
    </HargaFormatContext.Provider>
  );
};

export const useHargaFormat = () => {
  const context = useContext(HargaFormatContext);
  if (!context) {
    // Fallback to default if context not available
    return { format: '000.000', setFormat: () => {} };
  }
  return context;
};
