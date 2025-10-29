import React from 'react';

interface BudgetSliderProps {
  budget: number;
  onBudgetChange: (newBudget: number) => void;
}

const BudgetSlider: React.FC<BudgetSliderProps> = ({ budget, onBudgetChange }) => {
  return (
    <div className="flex items-center justify-center gap-3 p-1 bg-white/60 backdrop-blur-sm rounded-full shadow-md text-sm">
      <label htmlFor="budget-slider" className="font-bold text-stone-600 px-3 whitespace-nowrap">
        Max Budget: <span className="text-emerald-600">${budget}</span>
      </label>
      <input
        id="budget-slider"
        type="range"
        min="5"
        max="150"
        step="5"
        value={budget}
        onChange={(e) => onBudgetChange(parseInt(e.target.value, 10))}
        className="w-32 h-2 bg-stone-200 rounded-lg appearance-none cursor-pointer"
        style={{
            accentColor: 'rgb(245 158 11)', // amber-500
        }}
        aria-label="Set maximum recipe budget"
      />
    </div>
  );
};

export default BudgetSlider;
