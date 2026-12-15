export type CountryOption = { code: string; name: string; dialCode: string; phonePattern: RegExp; cities: string[] };
export const COUNTRIES: CountryOption[] = [
  { code: 'PK', name: 'Pakistan', dialCode: '+92', phonePattern: /^(?:03\d{9}|\+92\s?3\d{9}|0092\s?3\d{9})$/, cities: ['Karachi','Lahore','Islamabad','Rawalpindi','Faisalabad','Multan','Peshawar','Quetta','Sialkot','Gujranwala','Hyderabad','Bahawalpur','Abbottabad','Sukkur','Mardan','Gujrat','Sargodha','Sheikhupura','Jhelum','Rahim Yar Khan','Sahiwal','Okara','Kasur','Dera Ghazi Khan','Mingora','Nawabshah','Mirpur Khas','Larkana','Jacobabad','Chiniot','Wah Cantt','Taxila','Muzaffarabad','Gilgit','Skardu','Turbat','Gwadar','Khuzdar','Charsadda','Nowshera','Swat','Haripur'] },
  { code: 'AE', name: 'United Arab Emirates', dialCode: '+971', phonePattern: /^(?:\+971|00971)\s?5\d{8}$/, cities: ['Dubai','Abu Dhabi','Sharjah','Ajman','Al Ain'] },
  { code: 'SA', name: 'Saudi Arabia', dialCode: '+966', phonePattern: /^(?:\+966|00966)\s?5\d{8}$/, cities: ['Riyadh','Jeddah','Mecca','Medina','Dammam'] },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44', phonePattern: /^(?:\+44|0044)\s?7\d{9}$/, cities: ['London','Manchester','Birmingham','Glasgow','Liverpool'] },
  { code: 'US', name: 'United States', dialCode: '+1', phonePattern: /^(?:\+1|001)\s?\d{10}$/, cities: ['New York','Los Angeles','Chicago','Houston','Dallas'] },
  { code: 'CA', name: 'Canada', dialCode: '+1', phonePattern: /^(?:\+1|001)\s?\d{10}$/, cities: ['Toronto','Vancouver','Montreal','Calgary','Ottawa'] },
  { code: 'AU', name: 'Australia', dialCode: '+61', phonePattern: /^(?:\+61|0061)\s?4\d{8}$/, cities: ['Sydney','Melbourne','Brisbane','Perth','Adelaide'] },
  { code: 'QA', name: 'Qatar', dialCode: '+974', phonePattern: /^(?:\+974|00974)\s?\d{8}$/, cities: ['Doha','Al Rayyan','Al Wakrah'] },
  { code: 'OM', name: 'Oman', dialCode: '+968', phonePattern: /^(?:\+968|00968)\s?\d{8}$/, cities: ['Muscat','Salalah','Sohar','Nizwa'] },
  { code: 'KW', name: 'Kuwait', dialCode: '+965', phonePattern: /^(?:\+965|00965)\s?\d{8}$/, cities: ['Kuwait City','Hawally','Salmiya'] },
  { code: 'TR', name: 'Türkiye', dialCode: '+90', phonePattern: /^(?:\+90|0090)\s?5\d{9}$/, cities: ['Istanbul','Ankara','Izmir','Bursa'] },
  { code: 'DE', name: 'Germany', dialCode: '+49', phonePattern: /^(?:\+49|0049)\s?\d{10,11}$/, cities: ['Berlin','Hamburg','Munich','Cologne'] },
  { code: 'MY', name: 'Malaysia', dialCode: '+60', phonePattern: /^(?:\+60|0060)\s?1\d{8,9}$/, cities: ['Kuala Lumpur','George Town','Johor Bahru','Ipoh'] },
  { code: 'IN', name: 'India', dialCode: '+91', phonePattern: /^(?:\+91|0091)\s?[6-9]\d{9}$/, cities: ['Delhi','Mumbai','Bengaluru','Hyderabad','Chennai'] },
];
export const DEFAULT_COUNTRY = 'PK';
export function getCountry(code: string) { return COUNTRIES.find(country => country.code === code) || COUNTRIES[0]; }
