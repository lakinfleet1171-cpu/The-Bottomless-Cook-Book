import React, { useState } from 'react';

interface PantryFilterProps {
  ingredients: string[];
  onAdd: (ingredient: string) => void;
  onRemove: (ingredient: string) => void;
}

const PantryFilter: React.FC<PantryFilterProps> = ({ ingredients, onAdd, onRemove }) => {
  const [inputValue, setInputValue] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    // Allow adding multiple comma-separated ingredients at once
    const newIngredients = inputValue.split(',').map(a => a.trim()).filter(Boolean);
    if (newIngredients.length > 0) {
      newIngredients.forEach(onAdd);
      setInputValue('');
    }
  };

  return (
    <div className="w-full max-w-2xl p-4 bg-white/60 backdrop-blur-sm rounded-lg shadow-md">
      <form onSubmit={handleAdd} className="flex items-center gap-2 mb-3">
        <label htmlFor="pantry-input" className="font-bold text-stone-700 shrink-0">
          What's in Your Pantry?
        </label>
        <input
          id="pantry-input"
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="e.g., Chicken, Rice, Tomatoes"
          className="w-full px-3 py-2 bg-white/80 rounded-md shadow-sm focus:ring-2 focus:ring-amber-500 focus:outline-none transition duration-200 border border-stone-200"
          aria-label="Add ingredients you have, separated by commas"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-amber-500 text-white font-bold rounded-lg shadow-sm hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 transition duration-200"
        >
          Add
        </button>
      </form>
      {ingredients.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {ingredients.map((ingredient) => (
            <span key={ingredient} className="flex items-center gap-2 bg-emerald-100 text-emerald-800 text-sm font-semibold px-3 py-1 rounded-full animate-fade-in capitalize">
              {ingredient}
              <button
                onClick={() => onRemove(ingredient)}
                className="text-emerald-600 hover:text-emerald-800"
                aria-label={`Remove ${ingredient} from pantry`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export default PantryFilter;
