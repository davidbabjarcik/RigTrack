-- RigTrack 14.0: váhy k modelom z databázy techniky, ktoré firmy reálne používajú, a dva reproboxy QSC K.2 / KS,
-- ktoré v nej chýbali. Podľa technických listov výrobcov, neoverené. Údaje, ktoré model už má, ostávajú
-- (doplnia sa len chýbajúce) a overené záznamy sa nemenia.

insert into public.equipment_catalog (kind, manufacturer, model, attributes)
select 'audio', row->>'manufacturer', row->>'model', row->'attributes'
from jsonb_array_elements($r$[
  {"manufacturer": "Shure", "model": "SM58", "attributes": {"audioType": "microphone", "weightKg": 0.33}},
  {"manufacturer": "Shure", "model": "Beta 58A", "attributes": {"audioType": "microphone", "weightKg": 0.278}},
  {"manufacturer": "QSC", "model": "K12.2", "attributes": {"audioType": "speaker", "powered": "active", "peakW": 2000, "woofer": "1× 12″", "coverage": "75°", "maxSplPeakDb": 132, "freqRange": "45 Hz – 20 kHz", "freqResponse": "50 Hz – 20 kHz", "weightKg": 17.7, "boxHeightCm": 60.2, "boxWidthCm": 35.6, "boxDepthCm": 35}},
  {"manufacturer": "QSC", "model": "KS118", "attributes": {"audioType": "subwoofer", "powered": "active", "peakW": 3600, "woofer": "1× 18″", "maxSplPeakDb": 136, "freqRange": "35 Hz – 111 Hz", "freqResponse": "41 Hz – 98 Hz", "connectors": "2× XLR / jack, 2× XLR výstup", "weightKg": 47, "boxHeightCm": 64, "boxWidthCm": 52, "boxDepthCm": 78.5}}
]$r$::jsonb) as row
on conflict (kind, lower(manufacturer), lower(model))
do update set attributes = excluded.attributes || public.equipment_catalog.attributes, updated_at = now()
where not public.equipment_catalog.verified;
