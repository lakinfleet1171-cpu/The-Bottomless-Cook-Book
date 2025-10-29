
import React, { useState, useEffect } from 'react';
import type { Recipe, GroundingChunk } from '../types';

interface RecipeDisplayProps {
  recipe: Recipe;
  sources: GroundingChunk[];
  onDownload: (recipe: Recipe) => void;
  onSave: (recipe: Recipe) => void;
  onStartCooking: (recipe: Recipe) => void;
  isSaved: boolean;
}

// Helper to format numeric quantities, including converting them to common fractions.
const formatQuantity = (quantity: number | null): string => {
  if (quantity === null || quantity === 0) return '';

  // Use a small epsilon for floating point comparisons
  const EPSILON = 1e-5;

  // Round to a reasonable precision to handle floating point inaccuracies
  const rounded = Math.round(quantity * 100) / 100;
  const whole = Math.floor(rounded);
  const frac = rounded - whole;

  let fracStr = '';
  if (Math.abs(frac) < EPSILON) {
     fracStr = '';
  } else if (Math.abs(frac - 0.25) < EPSILON) {
    fracStr = '¼';
  } else if (Math.abs(frac - 0.33) < EPSILON || Math.abs(frac - 0.34) < EPSILON) {
    fracStr = '⅓';
  } else if (Math.abs(frac - 0.5) < EPSILON) {
    fracStr = '½';
  } else if (Math.abs(frac - 0.66) < EPSILON || Math.abs(frac - 0.67) < EPSILON) {
    fracStr = '⅔';
  } else if (Math.abs(frac - 0.75) < EPSILON) {
    fracStr = '¾';
  }

  const wholeStr = whole > 0 ? whole.toString() : '';

  if (wholeStr && fracStr) return `${wholeStr} ${fracStr}`;
  if (fracStr) return fracStr;
  if (wholeStr) return wholeStr;
  
  // Fallback for less common fractions
  return rounded.toFixed(2).replace(/\.?0+$/, '');
};


const RecipeDisplay: React.FC<RecipeDisplayProps> = ({ recipe, sources, onDownload, onSave, onStartCooking, isSaved }) => {
  const [displayRecipe, setDisplayRecipe] = useState<Recipe>(recipe);
  const [originalServings, setOriginalServings] = useState<number>(recipe.servings);

  useEffect(() => {
    setDisplayRecipe(recipe);
    setOriginalServings(recipe.servings);
  }, [recipe]);

  const handleServingsChange = (newServingsStr: string) => {
    const newServings = parseInt(newServingsStr, 10);
    if (isNaN(newServings) || newServings < 1) {
        // Handle empty input or invalid number without changing state
        setDisplayRecipe({ ...displayRecipe, servings: newServingsStr as any });
        return;
    }

    const ratio = newServings / originalServings;
    
    const newIngredients = recipe.ingredients.map(ing => {
      if (ing.quantity !== null && ing.quantity > 0) {
        return { ...ing, quantity: ing.quantity * ratio };
      }
      return ing;
    });

    setDisplayRecipe({
      ...displayRecipe,
      servings: newServings,
      ingredients: newIngredients,
    });
  };

  return (
    <div className="w-full max-w-4xl mx-auto bg-white rounded-2xl shadow-lg animate-fade-in overflow-hidden">
      <div className="w-full h-64 md:h-80 bg-stone-200">
        <img 
            src={recipe.imageUrl || `https://picsum.photos/seed/${encodeURIComponent(recipe.recipeName)}/800/400`}
            alt={recipe.recipeName}
            className="w-full h-full object-cover"
            onError={(e) => (e.currentTarget.src = `https://picsum.photos/seed/${encodeURIComponent(recipe.recipeName)}/800/400`)}
        />
      </div>
      <div className="p-8 md:p-12">
        <header className="text-center mb-8 border-b pb-6 border-stone-200">
          <h1 className="font-serif text-4xl md:text-5xl font-bold text-stone-800 mb-2">{recipe.recipeName}</h1>
          <p className="text-stone-500 italic max-w-2xl mx-auto">{recipe.description}</p>
        </header>

        <div className="flex flex-col md:flex-row justify-center items-center gap-6 md:gap-8 text-center text-stone-600 mb-10 flex-wrap">
            <div className="flex items-center justify-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              <div><strong>Prep Time:</strong> {recipe.prepTime}</div>
            </div>
            <div className="flex items-center justify-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.657 7.343A8 8 0 0117.657 18.657z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.879 16.121A3 3 0 1014.12 11.88a3 3 0 00-4.242 4.242z" /></svg>
              <div><strong>Cook Time:</strong> {recipe.cookTime}</div>
            </div>
            <div className="flex items-center justify-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <div><strong>Difficulty:</strong> {recipe.difficulty}</div>
            </div>
             <div className="flex items-center justify-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
              <div><strong>Est. Cost:</strong> ~${recipe.cost}</div>
            </div>
            <div className="flex items-center justify-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                <div><strong>Meal Type:</strong> {recipe.mealType}</div>
            </div>
            <div className="flex items-center justify-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              <div className="flex items-center gap-2">
                <strong>Servings:</strong>
                <input
                    type="number"
                    min="1"
                    value={displayRecipe.servings}
                    onChange={(e) => handleServingsChange(e.target.value)}
                    className="w-16 text-center font-semibold border border-stone-300 rounded-md p-1 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    aria-label="Adjust recipe servings"
                />
              </div>
            </div>
        </div>
        
        <div className="grid md:grid-cols-3 gap-12 mb-10">
          <div className="md:col-span-1">
            <h2 className="font-serif text-2xl font-bold mb-4 border-b-2 border-amber-400 pb-2">Ingredients</h2>
            <ul className="space-y-3 text-stone-700">
              {displayRecipe.ingredients.map((item, index) => (
                  <li key={index} className="flex items-start">
                    <span className="text-amber-600 font-bold mr-2 mt-1">&#8227;</span>
                    <span>
                      <strong>{formatQuantity(item.quantity)} {item.unit}</strong> {item.name}
                    </span>
                  </li>
              ))}
            </ul>
            <p className="text-xs italic text-stone-500 mt-4">
              Note: Ingredient quantities automatically adjust based on the serving size.
            </p>
          </div>
          <div className="md:col-span-2">
            <h2 className="font-serif text-2xl font-bold mb-4 border-b-2 border-amber-400 pb-2">Instructions</h2>
            <ol className="space-y-4 text-stone-700 list-decimal list-inside">
              {displayRecipe.instructions.map((step, index) => <li key={index} className="pl-2 leading-relaxed">{step}</li>)}
            </ol>
          </div>
        </div>

        <div className="text-center mt-12 flex justify-center flex-wrap gap-4">
          <button 
            onClick={() => onStartCooking(displayRecipe)}
            className="inline-flex items-center gap-2 px-8 py-3 bg-sky-500 text-white font-bold rounded-lg shadow-lg hover:bg-sky-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 transition duration-200"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
            </svg>
            Start Cooking
          </button>
           <button 
            onClick={() => onSave(displayRecipe)}
            disabled={isSaved}
            className="inline-flex items-center gap-2 px-8 py-3 bg-rose-500 text-white font-bold rounded-lg shadow-lg hover:bg-rose-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500 transition duration-200 disabled:bg-stone-400 disabled:cursor-not-allowed"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 20 20" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
            {isSaved ? 'Saved' : 'Save Recipe'}
          </button>
          <button 
            onClick={() => onDownload(displayRecipe)} 
            className="inline-flex items-center gap-2 px-8 py-3 bg-green-600 text-white font-bold rounded-lg shadow-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition duration-200">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            Download PDF
          </button>
        </div>

        {sources && sources.length > 0 && (
          <div className="mt-12 pt-6 border-t border-stone-200">
            <h3 className="text-sm font-bold text-stone-500 text-center mb-2">Recipe sources found on the web:</h3>
            <ul className="text-center text-xs text-stone-400 space-x-4">
              {sources.map((source, index) => (
                <li key={index} className="inline-block">
                  <a href={source.web.uri} target="_blank" rel="noopener noreferrer" className="hover:text-amber-600 hover:underline transition-colors">
                    {source.web.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default RecipeDisplay;
