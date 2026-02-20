import { useEffect, useRef } from "react";
import { X, ChevronUp, ChevronDown } from "lucide-react";

interface SearchBarProps {
    query: string;
    onQueryChange: (val: string) => void;
    onNext: () => void;
    onPrev: () => void;
    onClose: () => void;
    currentMatch: number;
    totalMatches: number;
}

export function SearchBar({
                              query,
                              onQueryChange,
                              onNext,
                              onPrev,
                              onClose,
                              currentMatch,
                              totalMatches
                          }: SearchBarProps) {
    const inputRef = useRef<HTMLInputElement>(null);

    // Auto-focus when opened
    useEffect(() => {
        if (inputRef.current) {
            inputRef.current.select();
        }
    }, []);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            e.preventDefault();
            if (e.shiftKey) onPrev();
            else onNext();
        } else if (e.key === "Escape") {
            e.preventDefault();
            onClose();
        }
    };

    return (
        <div className="search-bar-container">
            <input
                ref={inputRef}
                type="text"
                className="search-input"
                placeholder="Find in chat..."
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                onKeyDown={handleKeyDown}
            />
            {query && (
                <span className="search-count">
                    {totalMatches === 0 ? "0/0" : `${currentMatch}/${totalMatches}`}
                </span>
            )}
            <div className="search-actions">
                <button
                    className="search-btn"
                    onClick={onPrev}
                    disabled={totalMatches === 0}
                    title="Previous (Shift+Enter)"
                >
                    <ChevronUp size={16} />
                </button>
                <button
                    className="search-btn"
                    onClick={onNext}
                    disabled={totalMatches === 0}
                    title="Next (Enter)"
                >
                    <ChevronDown size={16} />
                </button>
                <button className="search-btn" onClick={onClose} title="Close (Esc)">
                    <X size={16} />
                </button>
            </div>
        </div>
    );
}