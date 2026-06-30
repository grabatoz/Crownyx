import { useState, useRef, useEffect } from 'react';
import { cn } from '../../utils/cn';
import { Search, X, Check } from '../../icons';

export const SearchSelect = ({
  options = [],
  value = '',
  onChange,
  placeholder = 'Select option...',
  className = '',
  error = '',
  label = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef(null);

  // Find currently selected option
  const selectedOption = options.find((opt) => opt.id === value);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter options based on search query (name or sku)
  const filteredOptions = options.filter((opt) => {
    const name = opt.name || '';
    const sku = opt.sku || '';
    const query = searchQuery.toLowerCase().trim();
    return name.toLowerCase().includes(query) || sku.toLowerCase().includes(query);
  });

  // Handle select option
  const handleSelect = (optionId) => {
    onChange(optionId);
    setIsOpen(false);
    setSearchQuery('');
  };

  // Handle clear selection
  const handleClear = (e) => {
    e.stopPropagation();
    onChange('');
    setSearchQuery('');
  };

  return (
    <div className={cn('relative w-full min-w-0', className)} ref={containerRef}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          {label}
        </label>
      )}

      {/* Trigger Button */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'input flex items-center justify-between cursor-pointer select-none min-h-[42px] gap-2 transition-all duration-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 min-w-0',
          isOpen && 'ring-2 ring-primary-500 border-transparent',
          error && 'border-red-500 focus:ring-red-500'
        )}
      >
        <span className={cn('truncate text-sm flex-1 min-w-0', !selectedOption && 'text-gray-400 dark:text-gray-500')}>
          {selectedOption ? (
            <span className="flex items-center gap-1.5 truncate min-w-0">
              <span className="font-medium text-gray-900 dark:text-gray-100 truncate flex-1 min-w-0">{selectedOption.name}</span>
              {selectedOption.sku && (
                <span className="text-xs text-gray-500 dark:text-gray-450 font-mono bg-gray-100 dark:bg-gray-750 px-1.5 py-0.5 rounded shrink-0">
                  {selectedOption.sku}
                </span>
              )}
            </span>
          ) : (
            placeholder
          )}
        </span>

        <div className="flex items-center gap-1 shrink-0">
          {selectedOption && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-750 rounded-full text-gray-405 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <span className="text-gray-400 pointer-events-none">
            <svg
              className={cn('w-4 h-4 transition-transform duration-200', isOpen && 'rotate-180')}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
            </svg>
          </span>
        </div>
      </div>

      {error && (
        <p className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl overflow-hidden transition-all duration-200">
          {/* Search Input Box */}
          <div className="p-2 border-b border-gray-100 dark:border-gray-700 flex items-center gap-2 bg-gray-50/50 dark:bg-gray-800/50">
            <Search className="w-4 h-4 text-gray-400 dark:text-gray-500 shrink-0 ml-1" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or SKU..."
              className="w-full bg-transparent border-none text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-550 focus:outline-none focus:ring-0 p-1"
              autoFocus
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="p-1 text-gray-400 hover:text-gray-650 dark:hover:text-gray-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Options List */}
          <div className="max-h-60 overflow-y-auto divide-y divide-gray-50 dark:divide-gray-700/50">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => {
                const isSelected = opt.id === value;
                return (
                  <div
                    key={opt.id}
                    onClick={() => handleSelect(opt.id)}
                    className={cn(
                      'flex items-center justify-between px-3.5 py-2.5 text-sm cursor-pointer transition-colors duration-150',
                      isSelected
                        ? 'bg-primary-50 dark:bg-primary-950/20 text-primary-600 dark:text-primary-400 font-medium'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                    )}
                  >
                    <div className="flex flex-col gap-0.5 truncate">
                      <span className="truncate">{opt.name}</span>
                      {opt.sku && (
                        <span className="text-xs text-gray-400 dark:text-gray-500 font-mono font-normal">
                          SKU: {opt.sku}
                        </span>
                      )}
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-primary-600 dark:text-primary-400 shrink-0 ml-2" />}
                  </div>
                );
              })
            ) : (
              <div className="px-3.5 py-4 text-center text-sm text-gray-400 dark:text-gray-500">
                No products found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
