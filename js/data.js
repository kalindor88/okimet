// Product Database (Unique Units)
const products = [
    {
        id: "ip13p-1",
        model: "iPhone 13 Pro",
        category: "iPhone 13",
        storage: "128GB",
        batteryHealth: "87%",
        condition: "Usado, leves marcas",
        subtitle: "Como de costumbre, extraordinario.",
        price: 2900000,
        image: "https://www.apple.com/v/iphone/home/bu/images/overview/select/iphone_13__gnwdyqfq7i2y_large.png",
        description: "Equipo seminuevo en gran condición. Funcionamiento 100% verificado."
    },
    {
        id: "ip13p-2",
        model: "iPhone 13 Pro",
        category: "iPhone 13",
        storage: "256GB",
        batteryHealth: "92%",
        condition: "Como nuevo, impecable",
        subtitle: "Como de costumbre, extraordinario.",
        price: 3100000,
        image: "https://www.apple.com/v/iphone/home/bu/images/overview/select/iphone_13__gnwdyqfq7i2y_large.png",
        description: "Equipo seminuevo en excelente estado estético y funcional sin rasguños visibles."
    },
    {
        id: "ip15p-1",
        model: "iPhone 15 Pro",
        category: "iPhone 15",
        storage: "256GB",
        batteryHealth: "99%",
        condition: "Open Box",
        subtitle: "Titanio. Tan fuerte. Tan ligero. Tan Pro.",
        price: 5299000,
        image: "https://www.apple.com/v/iphone/home/bu/images/overview/select/iphone_15_pro__bpnjhcrxofqu_large.png",
        description: "Equipo casi nuevo. Se sacó de su caja para exhibición pero nunca tuvo uso prolongado."
    },
    {
        id: "ip14-1",
        model: "iPhone 14",
        category: "iPhone 14",
        storage: "128GB",
        batteryHealth: "85%",
        condition: "Usado, buen estado",
        subtitle: "Lleno de maravillas.",
        price: 3200000,
        image: "https://www.apple.com/v/iphone/home/bu/images/overview/select/iphone_14__cjgvgyn9cquu_large.png",
        description: "El iPhone 14 funciona increíble. Muestra mínimos detalles de uso que no afectan en nada."
    },
    {
        id: "airpods-pro-1",
        model: "AirPods Pro",
        category: "Accesorios",
        storage: null,
        batteryHealth: "Excelente",
        condition: "Nuevo Sellado",
        subtitle: "Magia en tus oídos.",
        price: 1199000,
        image: "https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/MTJV3?wid=1144&hei=1144&fmt=jpeg&qlt=90&.v=1694014871985",
        description: "Cancelación Activa de Ruido de nivel superior."
    }
];

const categories = ["Todos", "iPhone 15", "iPhone 14", "iPhone 13", "Accesorios"];

const formatPrice = (price) => {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(price);
};
