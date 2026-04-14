export interface PIIReplacement {
  type: 'email' | 'phone' | 'ssn' | 'address' | 'name';
  original: string;
  mask: string;
}
