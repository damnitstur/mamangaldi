import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { X, Plus } from 'lucide-react';
import { BedConfiguration } from '@/types/Katalog';
import { useTitles } from '@/hooks/useTitles';

interface BedConfigurationSectionProps {
  bedConfigurations: BedConfiguration[];
  onUpdate: (configurations: BedConfiguration[]) => void;
}

export function BedConfigurationSection({
  bedConfigurations,
  onUpdate,
}: BedConfigurationSectionProps) {
  const titles = useTitles();
  const handleAdd = () => {
    onUpdate([...bedConfigurations, { type: 'double', count: 1, size: '120x200cm' }]);
  };

  const handleRemove = (index: number) => {
    onUpdate(bedConfigurations.filter((_, i) => i !== index));
  };

  const handleChange = (index: number, field: keyof BedConfiguration, value: any) => {
    const updated = [...bedConfigurations];
    updated[index] = { ...updated[index], [field]: value };
    onUpdate(updated);
  };

  return (
    <Card variant='clean'>
      <CardContent className="pt-6">
        <div className="space-y-4">
          {bedConfigurations.map((bed, index) => (
            <div key={index} className="border rounded-lg p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-sm">
                  {titles.pages.villas.form.bedConfig.bedNumber} #{index + 1}
                </h4>
                <Button type="button" variant="ghost" size="sm" onClick={() => handleRemove(index)}>
                  <X className="h-4 w-4 text-destructive" />
                </Button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div className="grid gap-2">
                  <Select
                    value={bed.type}
                    onValueChange={(value) =>
                      handleChange(index, 'type', value as BedConfiguration['type'])
                    }
                  >
                    <SelectTrigger className='w-full lg:w-fit'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectLabel>{titles.pages.villas.form.bedConfig.bedType}</SelectLabel>
                        <SelectItem value="single">Single</SelectItem>
                        <SelectItem value="double">Double</SelectItem>
                        <SelectItem value="king">King</SelectItem>
                        <SelectItem value="queen">Queen</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label>{titles.pages.villas.form.bedConfig.count}</Label>
                  <Input
                    type="number"
                    min="1"
                    value={bed.count}
                    onChange={(e) => handleChange(index, 'count', parseInt(e.target.value) || 1)}
                  />
                </div>

                <div className="grid gap-2">
                  <Label>{titles.pages.villas.form.bedConfig.size}</Label>
                  <Select
                    value={bed.size}
                    onValueChange={(value) => handleChange(index, 'size', value)}
                  >
                    <SelectTrigger className='w-full lg:w-fit'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="90x200cm">
                        {titles.pages.villas.form.bedConfig.singleSize}
                      </SelectItem>
                      <SelectItem value="120x200cm">
                        {titles.pages.villas.form.bedConfig.doubleSize}
                      </SelectItem>
                      <SelectItem value="160x200cm">
                        {titles.pages.villas.form.bedConfig.queensize}
                      </SelectItem>
                      <SelectItem value="180x200cm">
                        {titles.pages.villas.form.bedConfig.kingSize}
                      </SelectItem>
                      <SelectItem value="custom">
                        {titles.pages.villas.form.bedConfig.customSize}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {bed.size === 'custom' && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-2">
                    <Label>{titles.pages.villas.form.bedConfig.customLength}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={bed.custom_length || ''}
                      onChange={(e) =>
                        handleChange(
                          index,
                          'custom_length',
                          parseFloat(e.target.value) || undefined
                        )
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>{titles.pages.villas.form.bedConfig.customWidth}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={bed.custom_width || ''}
                      onChange={(e) =>
                        handleChange(index, 'custom_width', parseFloat(e.target.value) || undefined)
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          ))}

          <Button type="button" variant="outline" className="w-full" onClick={handleAdd}>
            <Plus className="h-4 w-4 mr-2" />
            {titles.pages.villas.form.bedConfig.addBed}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
