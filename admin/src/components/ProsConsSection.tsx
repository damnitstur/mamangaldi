import React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  FieldSet,
  FieldLegend,
  FieldSeparator,
} from '@/components/ui/field'
import { X, Plus } from 'lucide-react'
import { Advantage, Disadvantage } from '@/types/Katalog'
import { useTitles } from '@/hooks/useTitles'

interface ProsConsSectionProps {
  advantages: Advantage[]
  disadvantages: Disadvantage[]
  onAdvantagesChange: (advantages: Advantage[]) => void
  onDisadvantagesChange: (disadvantages: Disadvantage[]) => void
}

export function ProsConsSection({
  advantages,
  disadvantages,
  onAdvantagesChange,
  onDisadvantagesChange,
}: ProsConsSectionProps) {
  const titles = useTitles()
  const handleAddAdvantage = () => {
    onAdvantagesChange([...advantages, { advantage: '' }])
  }

  const handleRemoveAdvantage = (index: number) => {
    onAdvantagesChange(advantages.filter((_, i) => i !== index))
  }

  const handleAdvantageChange = (index: number, value: string) => {
    const updated = [...advantages]
    updated[index].advantage = value
    onAdvantagesChange(updated)
  }

  const handleAddDisadvantage = () => {
    onDisadvantagesChange([...disadvantages, { disadvantage: '' }])
  }

  const handleRemoveDisadvantage = (index: number) => {
    onDisadvantagesChange(disadvantages.filter((_, i) => i !== index))
  }

  const handleDisadvantageChange = (index: number, value: string) => {
    const updated = [...disadvantages]
    updated[index].disadvantage = value
    onDisadvantagesChange(updated)
  }

  return (
    <div className="space-y-6">
      <FieldSet>
        <FieldLegend>{titles.pages.villas.form.sections.advantages}</FieldLegend>
        <div className="space-y-3">
          {advantages.map((item, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input
                value={item.advantage}
                onChange={(e) => handleAdvantageChange(index, e.target.value)}
                placeholder={titles.pages.villas.form.proscons.advantagePlaceholder}
                className="flex-1"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleRemoveAdvantage(index)}
              >
                <X className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={handleAddAdvantage}
          >
            <Plus className="h-4 w-4 mr-2" />
            {titles.pages.villas.form.proscons.addAdvantage}
          </Button>
        </div>
      </FieldSet>

      <FieldSeparator />

      <FieldSet>
        <FieldLegend>{titles.pages.villas.form.sections.disadvantages}</FieldLegend>
        <div className="space-y-3">
          {disadvantages.map((item, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input
                value={item.disadvantage}
                onChange={(e) => handleDisadvantageChange(index, e.target.value)}
                placeholder={titles.pages.villas.form.proscons.disadvantagePlaceholder}
                className="flex-1"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleRemoveDisadvantage(index)}
              >
                <X className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={handleAddDisadvantage}
          >
            <Plus className="h-4 w-4 mr-2" />
            {titles.pages.villas.form.proscons.addDisadvantage}
          </Button>
        </div>
      </FieldSet>
    </div>
  )
}
