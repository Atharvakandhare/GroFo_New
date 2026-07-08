import axios from 'axios';

/**
 * Service to fetch product details from Open Food Facts API.
 * Documentation: https://world.openfoodfacts.org/data
 */
export const fetchFromOpenFoodFacts = async (barcode) => {
  try {
    const url = `https://world.openfoodfacts.org/api/v0/product/${barcode}.json`;
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'GoFroGroceryApp - Web - Version 1.0 - https://gofro.com'
      }
    });

    if (response.data.status === 1) {
      const product = response.data.product;
      
      // Normalize the data for our database
      return {
        success: true,
        source: 'OpenFoodFacts',
        data: {
          name: product.product_name || product.product_name_en || 'Unknown Product',
          brand: product.brands || null,
          barcode: barcode,
          description: product.generic_name || product.categories || null,
          images: product.image_url ? [product.image_url] : [],
          isVeg: product.ingredients_analysis_tags?.includes('en:vegan') || product.ingredients_analysis_tags?.includes('en:vegetarian') || true,
          categoryName: product.categories_tags?.[0]?.replace('en:', '') || null,
          unit: product.quantity?.match(/[a-zA-Z]+/)?.[0] || 'pcs',
          unitQuantity: product.quantity?.match(/[\d.]+/)?.[0] || '1',
        }
      };
    }

    return { success: false, message: 'Product not found in Open Food Facts' };
  } catch (error) {
    console.error('[OpenFoodFacts Service] Error:', error.message);
    return { success: false, message: 'Failed to fetch from Open Food Facts', error: error.message };
  }
};
