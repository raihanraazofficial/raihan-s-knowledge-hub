import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { MapPin, Truck } from 'lucide-react';

interface DeliveryLocationSelectorProps {
  productWeight: number;
  onLocationChange: (location: {
    zoneType: 'inside_dhaka' | 'outside_dhaka';
    area?: string;
    division?: string;
    district?: string;
    fullAddress: string;
  }) => void;
  onCourierChange: (courierId: string, courierName: string) => void;
  onDeliveryChargeChange: (charge: number) => void;
}

export function DeliveryLocationSelector({
  productWeight,
  onLocationChange,
  onCourierChange,
  onDeliveryChargeChange,
}: DeliveryLocationSelectorProps) {
  const [zoneType, setZoneType] = useState<'inside_dhaka' | 'outside_dhaka'>('inside_dhaka');
  const [selectedArea, setSelectedArea] = useState<string>('');
  const [selectedDivision, setSelectedDivision] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('');
  const [selectedCourier, setSelectedCourier] = useState<string>('');

  // Fetch delivery zones
  const { data: zones } = useQuery({
    queryKey: ['delivery-zones'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('delivery_zones')
        .select('*')
        .eq('is_active', true);
      if (error) throw error;
      return data;
    },
  });

  // Fetch couriers
  const { data: couriers } = useQuery({
    queryKey: ['courier-services'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courier_services')
        .select('*')
        .eq('is_active', true);
      if (error) throw error;
      return data;
    },
  });

  // Fetch shipping rates
  const { data: shippingRates } = useQuery({
    queryKey: ['shipping-rates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('shipping_rates')
        .select('*');
      if (error) throw error;
      return data;
    },
  });

  // Get inside Dhaka areas
  const insideDhakaAreas = zones?.filter(z => z.zone_type === 'inside_dhaka').map(z => z.area_name).filter(Boolean) || [];

  // Get outside Dhaka divisions
  const divisions = [...new Set(zones?.filter(z => z.zone_type === 'outside_dhaka').map(z => z.division).filter(Boolean))];

  // Get districts for selected division
  const districts = zones
    ?.filter(z => z.zone_type === 'outside_dhaka' && z.division === selectedDivision)
    .map(z => z.district)
    .filter(Boolean) || [];

  // Get available couriers based on zone type
  const availableCouriers = couriers?.filter(c => 
    zoneType === 'inside_dhaka' ? c.supports_inside_dhaka : c.supports_outside_dhaka
  ) || [];

  // Calculate delivery charge
  useEffect(() => {
    if (!selectedCourier || !shippingRates) {
      onDeliveryChargeChange(0);
      return;
    }

    const applicableRate = shippingRates.find(rate => 
      rate.courier_id === selectedCourier &&
      rate.zone_type === zoneType &&
      productWeight >= Number(rate.min_weight_kg) &&
      productWeight <= Number(rate.max_weight_kg)
    );

    if (applicableRate) {
      const baseRate = Number(applicableRate.base_rate);
      const perKgRate = Number(applicableRate.per_kg_rate);
      const totalCharge = baseRate + (productWeight * perKgRate);
      onDeliveryChargeChange(Math.round(totalCharge));
    } else {
      // Fallback rate
      const fallbackRate = zoneType === 'inside_dhaka' ? 60 : 120;
      onDeliveryChargeChange(fallbackRate);
    }
  }, [selectedCourier, zoneType, productWeight, shippingRates, onDeliveryChargeChange]);

  // Update location when selections change
  useEffect(() => {
    let fullAddress = '';
    if (zoneType === 'inside_dhaka' && selectedArea) {
      fullAddress = `${selectedArea}, Dhaka`;
      onLocationChange({
        zoneType,
        area: selectedArea,
        fullAddress,
      });
    } else if (zoneType === 'outside_dhaka' && selectedDivision && selectedDistrict) {
      fullAddress = `${selectedDistrict}, ${selectedDivision}`;
      onLocationChange({
        zoneType,
        division: selectedDivision,
        district: selectedDistrict,
        fullAddress,
      });
    }
  }, [zoneType, selectedArea, selectedDivision, selectedDistrict, onLocationChange]);

  // Update courier when selection changes
  useEffect(() => {
    if (selectedCourier) {
      const courier = couriers?.find(c => c.id === selectedCourier);
      if (courier) {
        onCourierChange(courier.id, courier.name);
      }
    }
  }, [selectedCourier, couriers, onCourierChange]);

  // Reset selections when zone type changes
  useEffect(() => {
    setSelectedArea('');
    setSelectedDivision('');
    setSelectedDistrict('');
    setSelectedCourier('');
  }, [zoneType]);

  return (
    <div className="space-y-4 p-4 border border-slate-700 rounded-lg bg-slate-900/50">
      <div className="flex items-center gap-2 text-white font-medium">
        <MapPin className="h-4 w-4 text-amber-400" />
        Delivery Location & Shipping
      </div>

      {/* Zone Type Selection */}
      <div className="space-y-2">
        <Label className="text-slate-300">Delivery Area *</Label>
        <Select value={zoneType} onValueChange={(v) => setZoneType(v as 'inside_dhaka' | 'outside_dhaka')}>
          <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="inside_dhaka">Inside Dhaka</SelectItem>
            <SelectItem value="outside_dhaka">Outside Dhaka</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Inside Dhaka - Area Selection */}
      {zoneType === 'inside_dhaka' && (
        <div className="space-y-2">
          <Label className="text-slate-300">Select Area *</Label>
          <Select value={selectedArea} onValueChange={setSelectedArea}>
            <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
              <SelectValue placeholder="Select your area" />
            </SelectTrigger>
            <SelectContent className="max-h-60">
              {insideDhakaAreas.map((area) => (
                <SelectItem key={area} value={area || ''}>
                  {area}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Outside Dhaka - Division & District Selection */}
      {zoneType === 'outside_dhaka' && (
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-slate-300">Division *</Label>
            <Select value={selectedDivision} onValueChange={(v) => {
              setSelectedDivision(v);
              setSelectedDistrict('');
            }}>
              <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                <SelectValue placeholder="Select division" />
              </SelectTrigger>
              <SelectContent>
                {divisions.map((division) => (
                  <SelectItem key={division} value={division || ''}>
                    {division}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">District *</Label>
            <Select 
              value={selectedDistrict} 
              onValueChange={setSelectedDistrict}
              disabled={!selectedDivision}
            >
              <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                <SelectValue placeholder="Select district" />
              </SelectTrigger>
              <SelectContent>
                {districts.map((district) => (
                  <SelectItem key={district} value={district || ''}>
                    {district}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {/* Courier Selection */}
      <div className="space-y-2">
        <Label className="text-slate-300 flex items-center gap-2">
          <Truck className="h-4 w-4" />
          Select Courier *
        </Label>
        <Select value={selectedCourier} onValueChange={setSelectedCourier}>
          <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
            <SelectValue placeholder="Select courier service" />
          </SelectTrigger>
          <SelectContent>
            {availableCouriers.map((courier) => (
              <SelectItem key={courier.id} value={courier.id}>
                {courier.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Product Weight Display */}
      {productWeight > 0 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-400">Product Weight:</span>
          <Badge variant="outline" className="border-slate-600 text-slate-300">
            {productWeight} kg
          </Badge>
        </div>
      )}
    </div>
  );
}
