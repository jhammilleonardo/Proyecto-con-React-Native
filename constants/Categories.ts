/**
 * Product Categories
 * 
 * Predefined categories and subcategories for the marketplace.
 * Localized for Cochabamba, Bolivia (Spanish).
 */

export interface Category {
    id: string;
    name: string;
    icon: string; // Material Community Icons name
    subcategories: string[];
}

export const CATEGORIES: Category[] = [
    {
        id: 'electronics',
        name: 'Electrónica',
        icon: 'laptop',
        subcategories: [
            'Celulares',
            'Computadoras',
            'Tablets',
            'Accesorios',
            'Audio y Video',
            'Cámaras',
            'Consolas y Videojuegos',
        ],
    },
    {
        id: 'vehicles',
        name: 'Vehículos',
        icon: 'car',
        subcategories: [
            'Autos',
            'Motos',
            'Bicicletas',
            'Repuestos y Accesorios',
            'Otros Vehículos',
        ],
    },
    {
        id: 'real-estate',
        name: 'Inmuebles',
        icon: 'home',
        subcategories: [
            'Casas en Venta',
            'Departamentos en Venta',
            'Terrenos',
            'Alquiler de Casas',
            'Alquiler de Departamentos',
            'Alquiler de Oficinas',
        ],
    },
    {
        id: 'home-garden',
        name: 'Hogar y Jardín',
        icon: 'sofa',
        subcategories: [
            'Muebles',
            'Electrodomésticos',
            'Decoración',
            'Jardín',
            'Herramientas',
            'Menaje',
        ],
    },
    {
        id: 'fashion',
        name: 'Moda',
        icon: 'tshirt-crew',
        subcategories: [
            'Ropa de Hombre',
            'Ropa de Mujer',
            'Ropa de Niños',
            'Calzado',
            'Accesorios',
            'Relojes y Joyas',
        ],
    },
    {
        id: 'sports',
        name: 'Deportes y Fitness',
        icon: 'basketball',
        subcategories: [
            'Equipamiento Deportivo',
            'Bicicletas',
            'Gimnasio y Fitness',
            'Camping y Outdoor',
            'Suplementos',
        ],
    },
    {
        id: 'services',
        name: 'Servicios',
        icon: 'account-hard-hat',
        subcategories: [
            'Construcción',
            'Reparaciones',
            'Limpieza',
            'Eventos',
            'Clases Particulares',
            'Otros Servicios',
        ],
    },
    {
        id: 'babies-kids',
        name: 'Bebés y Niños',
        icon: 'baby-carriage',
        subcategories: [
            'Ropa',
            'Juguetes',
            'Artículos de Bebé',
            'Muebles Infantiles',
            'Cochecitos y Sillas',
        ],
    },
    {
        id: 'books-music',
        name: 'Libros, Películas y Música',
        icon: 'book-open-variant',
        subcategories: [
            'Libros',
            'Revistas',
            'Películas',
            'Música',
            'Instrumentos Musicales',
        ],
    },
    {
        id: 'pets',
        name: 'Mascotas',
        icon: 'paw',
        subcategories: [
            'Perros',
            'Gatos',
            'Aves',
            'Accesorios para Mascotas',
            'Alimentos para Mascotas',
        ],
    },
    {
        id: 'other',
        name: 'Otros',
        icon: 'dots-horizontal',
        subcategories: [
            'Arte y Antigüedades',
            'Coleccionables',
            'Materiales de Construcción',
            'Industria y Oficina',
            'Varios',
        ],
    },
];

/**
 * Get category by ID
 */
export const getCategoryById = (id: string): Category | undefined => {
    return CATEGORIES.find((cat) => cat.id === id);
};

/**
 * Get all category names (for dropdown/select)
 */
export const getCategoryNames = (): string[] => {
    return CATEGORIES.map((cat) => cat.name);
};

/**
 * Get all subcategories for a category
 */
export const getSubcategories = (categoryId: string): string[] => {
    const category = getCategoryById(categoryId);
    return category?.subcategories ?? [];
};

/**
 * Common locations in Cochabamba
 */
export const LOCATIONS = [
    'Zona Norte',
    'Zona Sud',
    'Zona Este',
    'Zona Oeste',
    'Centro',
    'Cala Cala',
    'Tupuraya',
    'Alalay',
    'Sarco',
    'Quillacollo',
    'Sacaba',
    'Tiquipaya',
    'Colcapirhua',
    'Vinto',
    'Cercado',
    'Otro',
];

export default CATEGORIES;
