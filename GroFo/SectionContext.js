import React, { createContext, useState, useContext, useMemo } from 'react';
import { THEMES, COLORS } from './Theme';

export const SectionContext = createContext();

export const SectionProvider = ({ children }) => {
    const [activeSection, setActiveSection] = useState('FOOD'); // 'FOOD', 'GROCERY', 'FARMDIRECT'

    const currentTheme = useMemo(() => {
        return {
            ...COLORS,
            ...THEMES[activeSection]
        };
    }, [activeSection]);

    return (
        <SectionContext.Provider value={{ activeSection, setActiveSection, currentTheme }}>
            {children}
        </SectionContext.Provider>
    );
};

export const useSection = () => useContext(SectionContext);
