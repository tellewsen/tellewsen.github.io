// Body mass index, with the adult categories from
// https://en.wikipedia.org/wiki/Body_mass_index

export interface BmiCategory {
	label: string;
	/** Upper bound of the category, exclusive. */
	below: number;
	color: string;
}

/** In order from lowest to highest. */
export const BMI_CATEGORIES: BmiCategory[] = [
	{ label: 'Underweight (<18.5)', below: 18.5, color: '#ADD8E6' },
	{ label: 'Normal (18.5–24.9)', below: 25, color: '#90EE90' },
	{ label: 'Overweight (25–29.9)', below: 30, color: '#FFD580' },
	{ label: 'Obese (30+)', below: Infinity, color: '#FF7F7F' }
];

export function bmi(heightCm: number, weightKg: number): number {
	const heightM = heightCm / 100;
	return weightKg / (heightM * heightM);
}

export function bmiCategory(value: number): BmiCategory {
	return BMI_CATEGORIES.find((category) => value < category.below) ?? BMI_CATEGORIES.at(-1)!;
}
