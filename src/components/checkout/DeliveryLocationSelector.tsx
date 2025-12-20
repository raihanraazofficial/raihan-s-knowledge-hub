import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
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
    unionMunicipality?: string;
    wardNo?: string;
    fullAddress: string;
  }) => void;
  onCourierChange: (courierId: string, courierName: string) => void;
  onDeliveryChargeChange: (charge: number) => void;
}

const selectContentStyles = "bg-slate-800 border-slate-600 z-[100] shadow-xl max-h-[200px] overflow-y-auto";
const selectItemStyles = "text-slate-200 focus:bg-primary focus:text-primary-foreground cursor-pointer data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground";
const selectTriggerStyles = "bg-slate-800 border-slate-600 text-white hover:bg-slate-700 focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-slate-900";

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
  const [unionMunicipality, setUnionMunicipality] = useState<string>('');
  const [wardNo, setWardNo] = useState<string>('');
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

    const roundedWeight = Math.ceil(productWeight);
    const perKgRate = zoneType === 'inside_dhaka' ? insideDhakaPerKg : outsideDhakaPerKg;
    const totalCharge = Math.max(roundedWeight, 1) * perKgRate;
    onDeliveryChargeChange(Math.round(totalCharge));
  }, [selectedCourier, zoneType, productWeight, insideDhakaPerKg, outsideDhakaPerKg, onDeliveryChargeChange]);

  // Update location when selections change
  useEffect(() => {
    let fullAddress = '';
    if (zoneType === 'inside_dhaka' && selectedArea) {
      const wardPart = wardNo ? `, Ward ${wardNo}` : '';
      fullAddress = `${selectedArea}${wardPart}, Dhaka`;
      onLocationChange({
        zoneType,
        area: selectedArea,
        wardNo: wardNo || undefined,
        fullAddress,
      });
    } else if (zoneType === 'outside_dhaka' && selectedDivision && selectedDistrict && selectedUpazila) {
      const unionPart = unionMunicipality ? `, ${unionMunicipality}` : '';
      const wardPart = wardNo ? `, Ward ${wardNo}` : '';
      fullAddress = `${selectedUpazila}${unionPart}${wardPart}, ${selectedDistrict}, ${selectedDivision}`;
      onLocationChange({
        zoneType,
        division: selectedDivision,
        district: selectedDistrict,
        upazila: selectedUpazila,
        unionMunicipality: unionMunicipality || undefined,
        wardNo: wardNo || undefined,
        fullAddress,
      });
    }
  }, [zoneType, selectedArea, selectedDivision, selectedDistrict, selectedUpazila, unionMunicipality, wardNo, onLocationChange]);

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
    setUnionMunicipality('');
    setWardNo('');
    setSelectedCourier('');
  }, [zoneType]);

  // Reset district, upazila, union when division changes
  useEffect(() => {
    setSelectedDistrict('');
    setSelectedUpazila('');
    setUnionMunicipality('');
    setWardNo('');
  }, [selectedDivision]);

  // Reset upazila, union when district changes
  useEffect(() => {
    setSelectedUpazila('');
    setUnionMunicipality('');
    setWardNo('');
  }, [selectedDistrict]);

  return (
    <div className="space-y-4 p-4 border border-border rounded-lg bg-card/50">
      <div className="flex items-center gap-2 text-foreground font-medium">
        <MapPin className="h-4 w-4 text-primary" />
        Delivery Location & Shipping
      </div>

      {/* Zone Type Selection */}
      <div className="space-y-2">
        <Label className="text-slate-300 font-medium">Delivery Area *</Label>
        <Select value={zoneType} onValueChange={(v) => setZoneType(v as 'inside_dhaka' | 'outside_dhaka')}>
          <SelectTrigger className={selectTriggerStyles}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={selectContentStyles} position="popper" sideOffset={4}>
            <SelectItem value="inside_dhaka" className={selectItemStyles}>Inside Dhaka</SelectItem>
            <SelectItem value="outside_dhaka" className={selectItemStyles}>Outside Dhaka</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Inside Dhaka - Area Selection */}
      {zoneType === 'inside_dhaka' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-slate-300 font-medium">Select Area *</Label>
            <Select value={selectedArea} onValueChange={setSelectedArea}>
              <SelectTrigger className={selectTriggerStyles}>
                <SelectValue placeholder="Select your area" />
              </SelectTrigger>
              <SelectContent className={selectContentStyles} position="popper" sideOffset={4}>
                {insideDhakaAreas.map((area) => (
                  <SelectItem key={area} value={area} className={selectItemStyles}>
                    {area}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Ward Number for Inside Dhaka */}
          {selectedArea && (
            <div className="space-y-2">
              <Label className="text-slate-300 font-medium">Ward No (Optional)</Label>
              <Input
                type="text"
                placeholder="e.g., 15"
                value={wardNo}
                onChange={(e) => setWardNo(e.target.value)}
                className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-400"
              />
            </div>
          )}
        </div>
      )}

      {/* Outside Dhaka - Division, District, Upazila, Union, Ward */}
      {zoneType === 'outside_dhaka' && (
        <div className="space-y-4">
          {/* Division & District Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-slate-300 font-medium">Division *</Label>
              <Select value={selectedDivision} onValueChange={setSelectedDivision}>
                <SelectTrigger className={selectTriggerStyles}>
                  <SelectValue placeholder="Select division" />
                </SelectTrigger>
                <SelectContent className={selectContentStyles} position="popper" sideOffset={4}>
                  {divisions.map((division) => (
                    <SelectItem key={division} value={division} className={selectItemStyles}>
                      {division}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300 font-medium">District *</Label>
              <Select 
                value={selectedDistrict} 
                onValueChange={setSelectedDistrict}
                disabled={!selectedDivision}
              >
                <SelectTrigger className={selectTriggerStyles}>
                  <SelectValue placeholder="Select district" />
                </SelectTrigger>
                <SelectContent className={selectContentStyles} position="popper" sideOffset={4}>
                  {districts.map((district) => (
                    <SelectItem key={district} value={district} className={selectItemStyles}>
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
              <Label className="text-slate-300 font-medium">Upazila *</Label>
              <Select 
                value={selectedUpazila} 
                onValueChange={setSelectedUpazila}
                disabled={!selectedDistrict}
              >
                <SelectTrigger className={selectTriggerStyles}>
                  <SelectValue placeholder="Select upazila" />
                </SelectTrigger>
                <SelectContent className={selectContentStyles} position="popper" sideOffset={4}>
                  {upazilas.map((upazila) => (
                    <SelectItem key={upazila} value={upazila} className={selectItemStyles}>
                      {upazila}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Union/Municipality & Ward Row */}
          {selectedUpazila && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-slate-300 font-medium">Union/Municipality (Optional)</Label>
                <Input
                  type="text"
                  placeholder="e.g., Savar Pourasabha"
                  value={unionMunicipality}
                  onChange={(e) => setUnionMunicipality(e.target.value)}
                  className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-400"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300 font-medium">Ward No (Optional)</Label>
                <Input
                  type="text"
                  placeholder="e.g., 5"
                  value={wardNo}
                  onChange={(e) => setWardNo(e.target.value)}
                  className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-400"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Courier Selection */}
      <div className="space-y-2">
        <Label className="text-slate-300 font-medium flex items-center gap-2">
          <Truck className="h-4 w-4" />
          Select Courier *
        </Label>
        <Select value={selectedCourier} onValueChange={setSelectedCourier}>
          <SelectTrigger className={selectTriggerStyles}>
            <SelectValue placeholder="Select courier service" />
          </SelectTrigger>
          <SelectContent className={selectContentStyles} position="popper" sideOffset={4}>
            {availableCouriers.map((courier) => (
              <SelectItem key={courier.id} value={courier.id} className={selectItemStyles}>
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
            <span className="text-muted-foreground">Product Weight:</span>
            <Badge variant="outline" className="border-border text-muted-foreground">
              {productWeight} kg → {Math.ceil(productWeight)} kg (rounded)
            </Badge>
          </div>
          {selectedCourier && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Delivery Charge:</span>
              <Badge className="bg-primary/20 text-primary border-primary/30">
                ৳ {Math.round(Math.max(Math.ceil(productWeight), 1) * (zoneType === 'inside_dhaka' ? insideDhakaPerKg : outsideDhakaPerKg))}
              </Badge>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
