/** The ingredients of the domain model, part of `types.ts`, which re-exports them. */
import type { Micronutrients, SugarFibre } from '@core/calculations';
import type { ISODateTime } from './types';

/** A food item that dishes are made of. Nutrition is per 100 g. */
export interface Ingredient {
    id: number;
    name: string;
    gramsPerPackage: number;
    gramsInStock: number;
    caloriesPer100g: number;
    proteinPer100g: number;
    carbsPer100g: number;
    fatPer100g: number;
    pricePerPackage: number;
    /** Derived from package price and size on every save. */
    pricePerKg: number;
    /** Key of the store section (see section names), or null if unsorted. */
    storeSection: string | null;
    /** Vitamins and minerals in 100 g (#528, ADR 0076). One that is missing is unknown, not 0. */
    micronutrients?: Micronutrients;
    /** Sugar and fibre in 100 g (#567, ADR 0079). One that is missing is unknown, not 0. */
    sugarFibre?: SugarFibre;
    createdAt: ISODateTime;
    updatedAt: ISODateTime;
}

/** What is needed to create or update an ingredient; derived fields are computed. */
export type IngredientInput = Omit<Ingredient, 'id' | 'pricePerKg' | 'createdAt' | 'updatedAt' | 'gramsInStock' | 'storeSection' | 'micronutrients' | 'sugarFibre'> & {
    gramsInStock?: number;
    storeSection?: string | null;
    /** The whole set of values; an update without it leaves the stored ones as they are. */
    micronutrients?: Micronutrients;
    /** The same for sugar and fibre. */
    sugarFibre?: SugarFibre;
};

/** A new stock level for one ingredient. */
export interface StockUpdate {
    id: number;
    gramsInStock: number;
}
