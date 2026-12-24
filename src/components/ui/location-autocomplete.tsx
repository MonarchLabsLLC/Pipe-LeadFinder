"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import { MapPin, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { formatLocationResult, type LocationSearchResult } from "@/lib/location-label"

export interface NominatimResult extends LocationSearchResult {
  lat: string
  lon: string
}

interface LocationAutocompleteProps {
  value: string
  onChange: (val: string) => void
  onSelect?: (result: NominatimResult) => void
  placeholder?: string
  className?: string
  /** Id and aria attributes for the text box, so a visible label can name it. */
  inputProps?: Pick<React.ComponentProps<"input">, "id" | "aria-invalid" | "aria-describedby">
  inputRef?: React.Ref<HTMLInputElement>
  inputClassName?: string
}

export function LocationAutocomplete({
  value,
  onChange,
  onSelect,
  placeholder = "Search location...",
  className,
  inputProps,
  inputRef,
  inputClassName,
}: LocationAutocompleteProps) {
  const [results, setResults] = useState<NominatimResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined)
  const requestRef = useRef<AbortController | null>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      if (debounceRef.current) clearTimeout(debounceRef.current)
      requestRef.current?.abort()
    }
  }, [])

  const searchLocation = useCallback(async (query: string) => {
    if (query.length < 3) {
      setResults([])
      return
    }
    requestRef.current?.abort()
    const controller = new AbortController()
    requestRef.current = controller
    setIsSearching(true)
    try {
      const res = await fetch("/api/location-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
        signal: controller.signal,
      })
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data)) {
          setResults(data)
          setShowDropdown(true)
        }
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return
      /* silently fail */
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null
        setIsSearching(false)
      }
    }
  }, [])

  const handleInputChange = (val: string) => {
    onChange(val)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => searchLocation(val), 1_100)
  }

  const formatDisplayName = (result: NominatimResult): string => formatLocationResult(result)

  return (
    <div ref={wrapperRef} className={`relative ${className || ""}`}>
      <div className="relative">
        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          {...inputProps}
          ref={inputRef}
          autoComplete="off"
          value={value}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={() => {
            if (results.length > 0) setShowDropdown(true)
          }}
          placeholder={placeholder}
          className={cn(inputClassName, "pl-9")}
        />
        {isSearching && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>
      {showDropdown && results.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-popover rounded-md border border-border shadow-lg max-h-60 overflow-y-auto">
          {results.map((result, i) => (
            <button
              key={i}
              type="button"
              className="w-full text-left min-h-11 px-3 py-2.5 text-base hover:bg-accent transition-colors border-b last:border-0"
              onClick={() => {
                const display = formatDisplayName(result)
                onChange(display)
                onSelect?.(result)
                setShowDropdown(false)
              }}
            >
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                <span className="line-clamp-2">{formatDisplayName(result)}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
