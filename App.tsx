
import React, { useState, useCallback, useEffect } from 'react';
import SearchBar from './components/SearchBar';
import RecipeDisplay from './components/RecipeDisplay';
import ErrorAlert from './components/ErrorAlert';
import SavedRecipesList from './components/SavedRecipesList';
import AllergyFilter from './components/AllergyFilter';
import PantryFilter from './components/PantryFilter';
import BudgetSlider from './components/BudgetSlider';
import CookingMode from './components/CookingMode';
import RecipeSkeleton from './components/RecipeSkeleton';
import { fetchRecipe, fetchRecipeSuggestions } from './services/geminiService';
import { generateRecipePdf } from './services/pdfService';
import type { Recipe, GroundingChunk, RecipeDifficulty, MealTypeFilter } from './types';

type SearchMode = 'healthy' | 'big-backtivities';
type ActiveTab = 'search' | 'saved';

const App: React.FC = () => {
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [sources, setSources] = useState<GroundingChunk[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isSuggesting, setIsSuggesting] = useState<boolean>(false);
  const [searchMode, setSearchMode] = useState<SearchMode>('healthy');
  const [difficulty, setDifficulty] = useState<'Any' | RecipeDifficulty>('Any');
  const [mealType, setMealType] = useState<MealTypeFilter>('Any');
  const [budget, setBudget] = useState<number>(50);
  const [activeTab, setActiveTab] = useState<ActiveTab>('search');
  const [savedRecipes, setSavedRecipes] = useState<Recipe[]>([]);
  const [allergies, setAllergies] = useState<string[]>([]);
  const [pantryIngredients, setPantryIngredients] = useState<string[]>([]);
  const [isCookingMode, setIsCookingMode] = useState<boolean>(false);
  const [recipeForCooking, setRecipeForCooking] = useState<Recipe | null>(null);

  // Load saved data from localStorage on initial render
  useEffect(() => {
    try {
      const storedRecipes = localStorage.getItem('bottomless-cookbook-recipes');
      if (storedRecipes) setSavedRecipes(JSON.parse(storedRecipes));

      const storedAllergies = localStorage.getItem('bottomless-cookbook-allergies');
      if (storedAllergies) setAllergies(JSON.parse(storedAllergies));

      const storedPantry = localStorage.getItem('bottomless-cookbook-pantry');
      if (storedPantry) setPantryIngredients(JSON.parse(storedPantry));

    } catch (err) {
      console.error("Failed to load data from localStorage", err);
    }
  }, []);

  // Save recipes to localStorage whenever the list changes
  useEffect(() => {
    try {
      localStorage.setItem('bottomless-cookbook-recipes', JSON.stringify(savedRecipes));
    } catch (err) {
      console.error("Failed to save recipes to localStorage", err);
    }
  }, [savedRecipes]);

  // Save allergies to localStorage whenever the list changes
  useEffect(() => {
    try {
      localStorage.setItem('bottomless-cookbook-allergies', JSON.stringify(allergies));
    } catch (err) {
      console.error("Failed to save allergies to localStorage", err);
    }
  }, [allergies]);

  // Save pantry ingredients to localStorage whenever the list changes
  useEffect(() => {
    try {
      localStorage.setItem('bottomless-cookbook-pantry', JSON.stringify(pantryIngredients));
    } catch (err) {
      console.error("Failed to save pantry to localStorage", err);
    }
  }, [pantryIngredients]);


  const handleSearch = useCallback(async (query: string) => {
    setIsLoading(true);
    setError(null);
    setRecipe(null);
    setSources([]);
    setSuggestions([]); // Clear suggestions when a search starts

    try {
      const result = await fetchRecipe(query, searchMode, allergies, difficulty, budget, mealType);
      setRecipe(result.recipe);
      setSources(result.sources);
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [searchMode, allergies, difficulty, budget, mealType]);

  const handleRandomSearch = useCallback(async () => {
    setIsSuggesting(true);
    setError(null);
    setRecipe(null);
    setSuggestions([]);
  
    try {
      const result = await fetchRecipeSuggestions(searchMode, allergies, pantryIngredients, mealType);
      setSuggestions(result);
    } catch (err: any) {
      setError(err.message || 'Could not get suggestions at this time.');
    } finally {
      setIsSuggesting(false);
    }
  }, [searchMode, allergies, pantryIngredients, mealType]);

  const handleDownload = useCallback(async (recipeToDownload: Recipe) => {
    if (recipeToDownload) {
      // TODO: Add a loading indicator for PDF generation
      await generateRecipePdf(recipeToDownload);
    }
  }, []);
  
  const handleSaveRecipe = useCallback((recipeToSave: Recipe) => {
    setSavedRecipes(prev => {
      // Prevent duplicates
      if (prev.some(r => r.recipeName === recipeToSave.recipeName)) {
        return prev;
      }
      return [...prev, recipeToSave];
    });
  }, []);
  
  const handleDeleteRecipe = useCallback((recipeNameToDelete: string) => {
    setSavedRecipes(prev => prev.filter(r => r.recipeName !== recipeNameToDelete));
  }, []);
  
  const handleViewRecipe = useCallback((recipeToView: Recipe) => {
    setRecipe(recipeToView);
    setActiveTab('search');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAddAllergy = useCallback((allergyToAdd: string) => {
    const formattedAllergy = allergyToAdd.trim().toLowerCase();
    if (formattedAllergy && !allergies.includes(formattedAllergy)) {
      setAllergies(prev => [...prev, formattedAllergy]);
    }
  }, [allergies]);

  const handleRemoveAllergy = useCallback((allergyToRemove: string) => {
    setAllergies(prev => prev.filter(a => a !== allergyToRemove));
  }, []);

  const handleAddPantryIngredient = useCallback((ingredientToAdd: string) => {
    const formattedIngredient = ingredientToAdd.trim().toLowerCase();
    if (formattedIngredient && !pantryIngredients.includes(formattedIngredient)) {
      setPantryIngredients(prev => [...prev, formattedIngredient]);
    }
  }, [pantryIngredients]);

  const handleRemovePantryIngredient = useCallback((ingredientToRemove: string) => {
    setPantryIngredients(prev => prev.filter(i => i !== ingredientToRemove));
  }, []);

  const handleStartCooking = useCallback((recipeToCook: Recipe) => {
    setRecipeForCooking(recipeToCook);
    setIsCookingMode(true);
  }, []);

  const handleExitCooking = useCallback(() => {
    setIsCookingMode(false);
    setRecipeForCooking(null);
  }, []);

  const ModeToggle: React.FC = () => (
      <div className="flex items-center justify-center p-1 bg-white/60 backdrop-blur-sm rounded-full shadow-md">
          <button
              onClick={() => setSearchMode('healthy')}
              className={`w-32 text-center px-4 py-2 rounded-full font-bold transition-all duration-300 ease-in-out ${searchMode === 'healthy' ? 'bg-white shadow text-emerald-600' : 'text-stone-500 hover:bg-white/50'}`}
          >
              Healthy
          </button>
          <button
              onClick={() => setSearchMode('big-backtivities')}
              className={`w-32 text-center px-4 py-2 rounded-full font-bold transition-all duration-300 ease-in-out ${searchMode === 'big-backtivities' ? 'bg-white shadow text-rose-600' : 'text-stone-500 hover:bg-white/50'}`}
          >
              Big-Backtivities
          </button>
      </div>
  );

  const DifficultyToggle: React.FC = () => (
    <div className="flex items-center justify-center p-1 bg-white/60 backdrop-blur-sm rounded-full shadow-md text-sm">
      <span className="font-bold text-stone-600 px-3">Difficulty:</span>
      {(['Any', 'Easy', 'Medium', 'Hard'] as const).map((level) => (
        <button
          key={level}
          onClick={() => setDifficulty(level)}
          className={`px-4 py-1.5 rounded-full font-bold transition-all duration-300 ease-in-out ${
            difficulty === level
              ? 'bg-white shadow text-sky-600'
              : 'text-stone-500 hover:bg-white/50'
          }`}
        >
          {level}
        </button>
      ))}
    </div>
  );

  const MealTypeToggle: React.FC = () => (
    <div className="flex items-center justify-center p-1 bg-white/60 backdrop-blur-sm rounded-full shadow-md text-sm">
      <span className="font-bold text-stone-600 px-3">Meal:</span>
      {(['Any', 'Breakfast', 'Lunch', 'Dinner', 'Dessert'] as const).map((type) => (
        <button
          key={type}
          onClick={() => setMealType(type)}
          className={`px-3 py-1.5 rounded-full font-bold transition-all duration-300 ease-in-out ${
            mealType === type
              ? 'bg-white shadow text-amber-600'
              : 'text-stone-500 hover:bg-white/50'
          }`}
        >
          {type}
        </button>
      ))}
    </div>
  );


  const WelcomeMessage: React.FC = () => (
    <div className="text-center max-w-2xl p-8 bg-white/50 backdrop-blur-sm rounded-2xl shadow-sm">
        <h2 className="font-serif text-3xl font-bold text-stone-700 mb-2">Welcome to the Bottomless Cookbook</h2>
        <p className="text-stone-600">
            Select a mode, then tell us what you'd like to cook today. Or, add some ingredients you have on hand and click "Inspire Me!" for ideas.
        </p>
    </div>
  );

  const SuggestionList: React.FC<{
    items: string[];
    onSelect: (item: string) => void;
  }> = ({ items, onSelect }) => (
    <div className="w-full max-w-4xl mx-auto p-6 bg-white/60 backdrop-blur-sm rounded-2xl shadow-lg animate-fade-in">
      <h3 className="font-serif text-xl font-bold text-stone-700 text-center mb-4">Feeling inspired? Try one of these:</h3>
      <div className="flex flex-wrap justify-center gap-3">
        {items.map((item) => (
          <button
            key={item}
            onClick={() => onSelect(item)}
            className="px-4 py-2 bg-amber-100 text-amber-800 font-semibold rounded-full shadow-sm hover:bg-amber-200 hover:scale-105 transition-all duration-200 ease-in-out"
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div 
      className="min-h-screen w-full flex flex-col items-center p-4 sm:p-8 bg-cover bg-center" 
      style={{ backgroundImage: `url(https://picsum.photos/seed/cookbook/1920/1080)` }}
    >
        {isCookingMode && recipeForCooking && (
            <CookingMode recipe={recipeForCooking} onExit={handleExitCooking} />
        )}
        <div className="absolute inset-0 bg-amber-50/70"></div>
        <main className="relative z-10 flex flex-col items-center w-full space-y-6">
            <header className="text-center my-6">
              <h1 className="font-serif text-5xl sm:text-7xl font-extrabold text-stone-800 tracking-tight">The Bottomless Cookbook</h1>
            </header>
            
            <div className="w-full max-w-md flex justify-center border-b border-stone-300">
                <button
                    onClick={() => setActiveTab('search')}
                    className={`px-6 py-3 font-bold text-lg transition-colors duration-200 ${activeTab === 'search' ? 'border-b-2 border-amber-500 text-amber-600' : 'text-stone-500 hover:text-amber-500'}`}
                >
                    Search
                </button>
                <button
                    onClick={() => setActiveTab('saved')}
                    className={`px-6 py-3 font-bold text-lg transition-colors duration-200 relative ${activeTab === 'saved' ? 'border-b-2 border-amber-500 text-amber-600' : 'text-stone-500 hover:text-amber-500'}`}
                >
                    Saved Recipes
                    {savedRecipes.length > 0 && (
                      <span className="absolute top-2 right-0 -mr-2 bg-rose-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                        {savedRecipes.length}
                      </span>
                    )}
                </button>
            </div>

            {activeTab === 'search' && (
              <>
                <div className="flex flex-col items-center gap-4 w-full max-w-2xl">
                  <ModeToggle />
                  <div className="flex flex-wrap justify-center gap-4">
                    <DifficultyToggle />
                    <MealTypeToggle />
                    <BudgetSlider budget={budget} onBudgetChange={setBudget} />
                  </div>
                  <AllergyFilter
                    allergies={allergies}
                    onAdd={handleAddAllergy}
                    onRemove={handleRemoveAllergy}
                  />
                  <PantryFilter
                    ingredients={pantryIngredients}
                    onAdd={handleAddPantryIngredient}
                    onRemove={handleRemovePantryIngredient}
                  />
                </div>

                <SearchBar 
                  onSearch={handleSearch} 
                  isLoading={isLoading} 
                  onRandomSearch={handleRandomSearch}
                  isSuggesting={isSuggesting}
                />
              
                <div className="w-full flex justify-center mt-6">
                    {error && <ErrorAlert message={error} />}

                    {isLoading && <RecipeSkeleton />}

                    {!isLoading && !error && recipe && (
                      <RecipeDisplay 
                        recipe={recipe} 
                        sources={sources} 
                        onDownload={handleDownload}
                        onSave={handleSaveRecipe}
                        onStartCooking={handleStartCooking}
                        isSaved={savedRecipes.some(r => r.recipeName === recipe.recipeName)}
                      />
                    )}
                    
                    {!isLoading && !isSuggesting && !error && !recipe && suggestions.length > 0 && (
                      <SuggestionList items={suggestions} onSelect={handleSearch} />
                    )}

                    {!isLoading && !isSuggesting && !error && !recipe && suggestions.length === 0 && <WelcomeMessage />}
                </div>
              </>
            )}

            {activeTab === 'saved' && (
              <div className="w-full flex justify-center mt-6">
                <SavedRecipesList 
                  recipes={savedRecipes}
                  onView={handleViewRecipe}
                  onDelete={handleDeleteRecipe}
                />
              </div>
            )}
        </main>
    </div>
  );
};

export default App;
