import React, { useState } from 'react';

interface AllergyFilterProps {
  allergies: string[];
  onAdd: (allergy: string) => void;
  onRemove: (allergy: string) => void;
}

const AllergyFilter: React.FC<AllergyFilterProps> = ({ allergies, onAdd, onRemove }) => {
  const [inputValue, setInputValue] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    // Allow adding multiple comma-separated allergies at once
    const newAllergies = inputValue.split(',').map(a => a.trim()).filter(Boolean);
    if (newAllergies.length > 0) {
      newAllergies.forEach(onAdd);
      setInputValue('');
    }
  };

  return (
    <div className="w-full max-w-2xl p-4 bg-white/60 backdrop-blur-sm rounded-lg shadow-md">
      <form onSubmit={handleAdd} className="flex items-center gap-2 mb-3">
        <label htmlFor="allergy-input" className="font-bold text-stone-700 shrink-0">
          Allergies & Dislikes:
        </label>
        <input
          id="allergy-input"
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="e.g., Peanuts, Cilantro, Gluten"
          className="w-full px-3 py-2 bg-white/80 rounded-md shadow-sm focus:ring-2 focus:ring-amber-500 focus:outline-none transition duration-200 border border-stone-200"
          aria-label="Add allergies or dislikes, separated by commas"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-amber-500 text-white font-bold rounded-lg shadow-sm hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 transition duration-200"
        >
          Add
        </button>
      </form>
      {allergies.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {allergies.map((allergy) => (
            <span key={allergy} className="flex items-center gap-2 bg-sky-100 text-sky-800 text-sm font-semibold px-3 py-1 rounded-full animate-fade-in capitalize">
              {allergy}
              <button
                onClick={() => onRemove(allergy)}
                className="text-sky-600 hover:text-sky-800"
                aria-label={`Remove ${allergy} filter`}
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

export default AllergyFilter;