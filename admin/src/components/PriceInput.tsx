import React, { useState, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface PriceInputProps {
    value?: number | string
    onChange: (value: number) => void
    label?: string
    required?: boolean
    placeholder?: string
    error?: string
    disabled?: boolean
    className?: string
}

/**
 * PriceInput - Controlled price input component for Rupiah currency
 * 
 * Features:
 * - Only accepts digits
 * - Auto-formats display with thousands separator
 * - Stores and returns clean integer value
 * - Uses Intl.NumberFormat for consistent formatting
 * 
 * Usage:
 * <PriceInput
 *   value={price}
 *   onChange={(val) => setPrice(val)}
 *   label="Price"
 *   required
 * />
 */
export function PriceInput({
    value,
    onChange,
    label,
    required,
    placeholder = '0',
    error,
    disabled = false,
    className = '',
}: PriceInputProps) {
    // Internal state for display (formatted)
    const [displayValue, setDisplayValue] = useState<string>('')

    // Update display when value prop changes (e.g., when loading from API)
    useEffect(() => {
        if (value !== undefined && value !== null && value !== '') {
            const numVal = typeof value === 'string' ? parseInt(value, 10) : value
            if (!isNaN(numVal)) {
                setDisplayValue(formatNumber(numVal))
            } else {
                setDisplayValue('')
            }
        } else {
            setDisplayValue('')
        }
    }, [value])

    /**
     * Format number with thousands separator (Intl API)
     * Example: 1000000 → "1.000.000"
     */
    function formatNumber(num: number): string {
        if (!num || isNaN(num)) return ''
        return new Intl.NumberFormat('id-ID').format(Math.floor(num))
    }

    /**
     * Sanitize: Extract only digits from input
     * Example: "1.000.000" → "1000000"
     */
    function sanitize(str: string): string {
        return str.replace(/\D/g, '')
    }

    /**
     * Handle input change
     * 1. Sanitize (only digits)
     * 2. Format for display
     * 3. Return clean integer to parent
     */
    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
        const rawInput = e.target.value

        // Sanitize: remove all non-digits
        const sanitized = sanitize(rawInput)

        // Update display with formatted version
        const numVal = sanitized === '' ? 0 : parseInt(sanitized, 10)
        setDisplayValue(sanitized === '' ? '' : formatNumber(numVal))

        // Return clean integer to parent
        onChange(numVal)
    }

    /**
     * Handle focus: show raw number for editing
     */
    function handleFocus(e: React.FocusEvent<HTMLInputElement>) {
        // Show the raw number without formatting for easier editing
        const numVal = typeof value === 'string' ? parseInt(value, 10) : (value as number)
        if (!isNaN(numVal) && numVal !== 0) {
            e.target.value = numVal.toString()
        }
    }

    /**
     * Handle blur: format and restore
     */
    function handleBlur() {
        const numVal = typeof value === 'string' ? parseInt(value, 10) : (value as number)
        if (!isNaN(numVal)) {
            setDisplayValue(formatNumber(numVal))
        }
    }

    return (
        <div className="grid gap-3">
            {label && (
                <Label htmlFor={label}>
                    {label}
                    {required && <span className="text-red-500 ml-1">*</span>}
                </Label>
            )}
            <Input
                id={label}
                type="text"
                inputMode="numeric"
                value={displayValue}
                onChange={handleChange}
                onFocus={handleFocus}
                onBlur={handleBlur}
                placeholder={placeholder}
                disabled={disabled}
                className={`${error ? 'border-red-500' : ''} ${className}`}
            />
            {error && <p className="text-xs text-red-500">{error}</p>}
        </div>
    )
}

export default PriceInput
