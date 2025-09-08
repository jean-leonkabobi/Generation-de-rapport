const PDFDocument = require('pdfkit');
const fs = require('fs');
const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const StockMovement = require('../models/StockMovement');
const User = require('../models/User');

// Fonction utilitaire pour dessiner les cellules du tableau
const drawTable = (doc, x, y, width, height, text, align = 'left') => {
    doc.rect(x, y, width, height).stroke();
    doc.text(text, x + 5, y + 5, { width: width - 10, align: align });
};

const generateReport = async (req, res) => {
    try {
        // Récupérer les données
        const products = await Product.find();
        const suppliers = await Supplier.find();
        const stockMovements = await StockMovement.find();
        const users = await User.find();

        // Créer le document PDF
        const doc = new PDFDocument({ margin: 50 });
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename=rapport_historique.pdf');
        doc.pipe(res);

        // Titre du document
        doc.fontSize(20).text('Rapport Historique', { align: 'center' }).moveDown(1);

        // ==================== TABLEAU DES PRODUITS ====================
        doc.fontSize(16).text('1. Rapports des Produits', { underline: true, align: 'center'}).moveDown(0.5);

        if (products.length > 0) {
            // En-têtes du tableau
            const productHeaders = ['Nom', 'Catégorie', 'Prix', 'Unité', 'Stock Actuel', 'Stock Min'];
            const productColWidths = [100, 90, 70, 100, 100, 100];
            let y = doc.y;

            // Dessiner les en-têtes
            productHeaders.forEach((header, i) => {
                drawTable(doc, 50 + productColWidths.slice(0, i).reduce((a, b) => a + b, 0), y, productColWidths[i], 30, header, 'center');
            });
            y += 30;

            // Dessiner les lignes de données
            products.forEach(product => {
                const row = [
                    product.name || 'N/A',
                    product.category || 'N/A',
                    `${product.price || 0} dt`,
                    product.unit || 'N/A',
                    product.currentStock || 0,
                    product.minStock || 0
                ];

                if (y > doc.page.height - 100) {
                    doc.addPage();
                    y = 50;
                    productHeaders.forEach((header, i) => {
                        drawTable(doc, 50 + productColWidths.slice(0, i).reduce((a, b) => a + b, 0), y, productColWidths[i], 30, header, 'center');
                    });
                    y += 30;
                }

                row.forEach((cell, i) => {
                    drawTable(doc, 50 + productColWidths.slice(0, i).reduce((a, b) => a + b, 0), y, productColWidths[i], 60, cell);
                });
                y += 60;
            });
        } else {
            doc.text('Aucun produit trouvé');
        }

        // ==================== TABLEAU DES FOURNISSEURS ====================
        // Nouvelle page pour les fournisseurs
        doc.addPage();
        doc.fontSize(16).text('2. Rapports des Fournisseurs', { underline: true, align: 'center' }).moveDown(0.5);

        if (suppliers.length > 0) {
            const supplierHeaders = ['Nom', 'Catégories', 'Téléphone', 'Email', 'Adresse'];
            const supplierColWidths = [100, 90, 90, 170, 110];
            let y = doc.y;

            // En-têtes
            supplierHeaders.forEach((header, i) => {
                drawTable(doc, 50 + supplierColWidths.slice(0, i).reduce((a, b) => a + b, 0), y, supplierColWidths[i], 30, header, 'center');
            });
            y += 30;

            // Données
            suppliers.forEach(supplier => {
                const categories = supplier.categories ? supplier.categories.join(', ') : 'Aucune';
                const contacts = supplier.contacts || {};

                const row = [
                    supplier.name || 'N/A',
                    categories,
                    contacts.phone || 'N/A',
                    contacts.email || 'N/A',
                    contacts.address || 'N/A'
                ];

                if (y > doc.page.height - 100) {
                    doc.addPage();
                    y = 50;
                    supplierHeaders.forEach((header, i) => {
                        drawTable(doc, 50 + supplierColWidths.slice(0, i).reduce((a, b) => a + b, 0), y, supplierColWidths[i], 30, header, 'center');
                    });
                    y += 30;
                }

                row.forEach((cell, i) => {
                    drawTable(doc, 50 + supplierColWidths.slice(0, i).reduce((a, b) => a + b, 0), y, supplierColWidths[i], 80, cell);
                });
                y += 80;
            });
        } else {
            doc.text('Aucun fournisseur trouvé');
        }

        // ==================== TABLEAU DES MOUVEMENTS DE STOCK ====================
        // Nouvelle page pour les mouvements de stock
        doc.addPage();
        doc.fontSize(16).text('3. Rapports des Mouvements de Stock', { underline: true, align: 'center' }).moveDown(0.5);

        if (stockMovements.length > 0) {
            const movementHeaders = ['Date', 'Type', 'Catégorie', 'Produit', 'Quantité', 'Prix Unitaire', 'Référence'];
            const movementColWidths = [80, 60, 80, 70, 80, 80, 100];
            let y = doc.y;

            // En-têtes
            movementHeaders.forEach((header, i) => {
                drawTable(doc, 50 + movementColWidths.slice(0, i).reduce((a, b) => a + b, 0), y, movementColWidths[i], 40, header, 'center');
            });
            y += 40;

            // Données
            stockMovements.forEach(movement => {
                const row = [
                    new Date(movement.date).toLocaleDateString(),
                    movement.type || 'N/A',
                    movement.category || 'N/A',
                    movement.product || 'N/A',
                    movement.quantity || 0,
                    `${movement.unitPrice || 0} €`,
                    movement.reference || 'N/A'
                ];

                if (y > doc.page.height - 100) {
                    doc.addPage();
                    y = 50;
                    movementHeaders.forEach((header, i) => {
                        drawTable(doc, 50 + movementColWidths.slice(0, i).reduce((a, b) => a + b, 0), y, movementColWidths[i], 40, header, 'center');
                    });
                    y += 40;
                }

                row.forEach((cell, i) => {
                    drawTable(doc, 50 + movementColWidths.slice(0, i).reduce((a, b) => a + b, 0), y, movementColWidths[i], 40, cell);
                });
                y += 40;
            });
        } else {
            doc.text('Aucun mouvement de stock trouvé');
        }

        // ==================== TABLEAU DES UTILISATEURS ====================
        // Nouvelle page pour les utilisateurs
        doc.addPage();
        doc.fontSize(16).text('4. Rapports des Utilisateurs', { underline: true, align: 'center' }).moveDown(0.5);

        if (users.length > 0) {
            const userHeaders = ['Nom', 'Email', 'Rôle'];
            const userColWidths = [150, 200, 100];
            let y = doc.y;

            // En-têtes
            userHeaders.forEach((header, i) => {
                drawTable(doc, 50 + userColWidths.slice(0, i).reduce((a, b) => a + b, 0), y, userColWidths[i], 30, header, 'center');
            });
            y += 30;

            // Données
            users.forEach(user => {
                const row = [
                    user.name || 'N/A',
                    user.email || 'N/A',
                    user.role || 'N/A'
                ];

                if (y > doc.page.height - 100) {
                    doc.addPage();
                    y = 50;
                    userHeaders.forEach((header, i) => {
                        drawTable(doc, 50 + userColWidths.slice(0, i).reduce((a, b) => a + b, 0), y, userColWidths[i], 30, header, 'center');
                    });
                    y += 30;
                }

                row.forEach((cell, i) => {
                    drawTable(doc, 50 + userColWidths.slice(0, i).reduce((a, b) => a + b, 0), y, userColWidths[i], 50, cell);
                });
                y += 50;
            });
        } else {
            doc.text('Aucun utilisateur trouvé');
        }

        doc.end();
    } catch (error) {
        console.error('Erreur lors de la génération du rapport:', error);
        res.status(500).json({ message: 'Erreur lors de la génération du rapport' });
    }
};

module.exports = {
    generateReport
};