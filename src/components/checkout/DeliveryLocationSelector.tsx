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
  insideDhakaPerKg: number;
  outsideDhakaPerKg: number;
  onLocationChange: (location: {
    zoneType: 'inside_dhaka' | 'outside_dhaka';
    area?: string;
    division?: string;
    district?: string;
    upazila?: string;
    fullAddress: string;
  }) => void;
  onCourierChange: (courierId: string, courierName: string) => void;
  onDeliveryChargeChange: (charge: number) => void;
}

export function DeliveryLocationSelector({
  productWeight,
  insideDhakaPerKg,
  outsideDhakaPerKg,
  onLocationChange,
  onCourierChange,
  onDeliveryChargeChange,
}: DeliveryLocationSelectorProps) {
  const [zoneType, setZoneType] = useState<'inside_dhaka' | 'outside_dhaka'>('inside_dhaka');
  const [selectedArea, setSelectedArea] = useState<string>('');
  const [selectedDivision, setSelectedDivision] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('');
  const [selectedUpazila, setSelectedUpazila] = useState<string>('');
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

  // Get inside Dhaka areas (unique)
  const insideDhakaAreas = [...new Set(
    zones?.filter(z => z.zone_type === 'inside_dhaka')
      .map(z => z.area_name)
      .filter(Boolean) as string[]
  )].sort();

  // Get outside Dhaka divisions (unique)
  const divisions = [...new Set(
    zones?.filter(z => z.zone_type === 'outside_dhaka')
      .map(z => z.division)
      .filter(Boolean) as string[]
  )].sort();

  // Get districts for selected division (unique)
  const districts = [...new Set(
    zones?.filter(z => z.zone_type === 'outside_dhaka' && z.division === selectedDivision)
      .map(z => z.district)
      .filter(Boolean) as string[]
  )].sort();

  // Get upazilas for selected district (unique)
  const upazilas = [...new Set(
    zones?.filter(z => 
      z.zone_type === 'outside_dhaka' && 
      z.division === selectedDivision && 
      z.district === selectedDistrict
    )
      .map(z => z.upazila)
      .filter(Boolean) as string[]
  )].sort();

  // Get available couriers based on zone type
  const availableCouriers = couriers?.filter(c => 
    zoneType === 'inside_dhaka' ? c.supports_inside_dhaka : c.supports_outside_dhaka
  ) || [];

  // Calculate delivery charge using per-product rates with ceiling rounding
  useEffect(() => {
    if (!selectedCourier) {
      onDeliveryChargeChange(0);
      return;
    }

    // Round up to next kg (0.5kg → 1kg, 1.1kg → 2kg)
    const roundedWeight = Math.ceil(productWeight);
    const perKgRate = zoneType === 'inside_dhaka' ? insideDhakaPerKg : outsideDhakaPerKg;
    const totalCharge = Math.max(roundedWeight, 1) * perKgRate; // Minimum 1kg charge
    onDeliveryChargeChange(Math.round(totalCharge));
  }, [selectedCourier, zoneType, productWeight, insideDhakaPerKg, outsideDhakaPerKg, onDeliveryChargeChange]);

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
    } else if (zoneType === 'outside_dhaka' && selectedDivision && selectedDistrict && selectedUpazila) {
      fullAddress = `${selectedUpazila}, ${selectedDistrict}, ${selectedDivision}`;
      onLocationChange({
        zoneType,
        division: selectedDivision,
        district: selectedDistrict,
        upazila: selectedUpazila,
        fullAddress,
      });
    }
  }, [zoneType, selectedArea, selectedDivision, selectedDistrict, selectedUpazila, onLocationChange]);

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
    setSelectedUpazila('');
    setSelectedCourier('');
  }, [zoneType]);

  // Reset district and upazila when division changes
  useEffect(() => {
    setSelectedDistrict('');
    setSelectedUpazila('');
  }, [selectedDivision]);

  // Reset upazila when district changes
  useEffect(() => {
    setSelectedUpazila('');
  }, [selectedDistrict]);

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
          <SelectContent className="bg-slate-900 border-slate-700 z-50">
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
            <SelectContent className="max-h-60 bg-slate-900 border-slate-700 z-50">
              {insideDhakaAreas.map((area) => (
                <SelectItem key={area} value={area}>
                  {area}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Outside Dhaka - Division, District & Upazila Selection */}
      {zoneType === 'outside_dhaka' && (
        <div className="space-y-4">
          {/* Division & District Row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-slate-300">Division *</Label>
              <Select value={selectedDivision} onValueChange={setSelectedDivision}>
                <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                  <SelectValue placeholder="Select division" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700 z-50">
                  {divisions.map((division) => (
                    <SelectItem key={division} value={division}>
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
                <SelectContent className="max-h-60 bg-slate-900 border-slate-700 z-50">
                  {districts.map((district) => (
                    <SelectItem key={district} value={district}>
                      {district}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Upazila Selection */}
          {selectedDistrict && upazilas.length > 0 && (
            <div className="space-y-2">
              <Label className="text-slate-300">Upazila *</Label>
              <Select 
                value={selectedUpazila} 
                onValueChange={setSelectedUpazila}
                disabled={!selectedDistrict}
              >
                <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                  <SelectValue placeholder="Select upazila" />
                </SelectTrigger>
                <SelectContent className="max-h-60 bg-slate-900 border-slate-700 z-50">
                  {upazilas.map((upazila) => (
                    <SelectItem key={upazila} value={upazila}>
                      {upazila}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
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
          <SelectContent className="bg-slate-900 border-slate-700 z-50">
            {availableCouriers.map((courier) => (
              <SelectItem key={courier.id} value={courier.id}>
                {courier.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Product Weight & Delivery Charge Display */}
      {productWeight > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Product Weight:</span>
            <Badge variant="outline" className="border-slate-600 text-slate-300">
              {productWeight} kg → {Math.ceil(productWeight)} kg (rounded)
            </Badge>
          </div>
          {selectedCourier && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Delivery Charge:</span>
              <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
                ৳ {Math.round(Math.max(Math.ceil(productWeight), 1) * (zoneType === 'inside_dhaka' ? insideDhakaPerKg : outsideDhakaPerKg))}
              </Badge>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
