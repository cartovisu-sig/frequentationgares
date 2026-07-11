ol.proj.proj4.register(proj4);
//ol.proj.get("IGNF:LAMB93").setExtent([220712.742475, 6425023.503675, 1141355.496300, 6987185.893178]);
var wms_layers = [];

var format_Pays_0 = new ol.format.GeoJSON();
var features_Pays_0 = format_Pays_0.readFeatures(json_Pays_0, 
            {dataProjection: 'EPSG:4326', featureProjection: 'IGNF:LAMB93'});
var jsonSource_Pays_0 = new ol.source.Vector({
    attributions: ' ',
});
jsonSource_Pays_0.addFeatures(features_Pays_0);
var lyr_Pays_0 = new ol.layer.Vector({
                declutter: false,
                source:jsonSource_Pays_0, 
                style: style_Pays_0,
                popuplayertitle: 'Pays',
                interactive: false,
                title: '<img src="styles/legend/Pays_0.png" /> Pays'
            });
var format_Rgions_1 = new ol.format.GeoJSON();
var features_Rgions_1 = format_Rgions_1.readFeatures(json_Rgions_1, 
            {dataProjection: 'EPSG:4326', featureProjection: 'IGNF:LAMB93'});
var jsonSource_Rgions_1 = new ol.source.Vector({
    attributions: ' ',
});
jsonSource_Rgions_1.addFeatures(features_Rgions_1);
var lyr_Rgions_1 = new ol.layer.Vector({
                declutter: false,
                source:jsonSource_Rgions_1, 
                style: style_Rgions_1,
                popuplayertitle: 'Régions',
                interactive: false,
                title: '<img src="styles/legend/Rgions_1.png" /> Régions'
            });
var format_Dpartements_2 = new ol.format.GeoJSON();
var features_Dpartements_2 = format_Dpartements_2.readFeatures(json_Dpartements_2, 
            {dataProjection: 'EPSG:4326', featureProjection: 'IGNF:LAMB93'});
var jsonSource_Dpartements_2 = new ol.source.Vector({
    attributions: ' ',
});
jsonSource_Dpartements_2.addFeatures(features_Dpartements_2);
var lyr_Dpartements_2 = new ol.layer.Vector({
                declutter: false,
                source:jsonSource_Dpartements_2, 
                style: style_Dpartements_2,
                popuplayertitle: 'Départements',
                interactive: false,
                title: '<img src="styles/legend/Dpartements_2.png" /> Départements'
            });
var format_France_3 = new ol.format.GeoJSON();
var features_France_3 = format_France_3.readFeatures(json_France_3, 
            {dataProjection: 'EPSG:4326', featureProjection: 'IGNF:LAMB93'});
var jsonSource_France_3 = new ol.source.Vector({
    attributions: ' ',
});
jsonSource_France_3.addFeatures(features_France_3);
var lyr_France_3 = new ol.layer.Vector({
                declutter: false,
                source:jsonSource_France_3, 
                style: style_France_3,
                popuplayertitle: 'France',
                interactive: false,
                title: '<img src="styles/legend/France_3.png" /> France'
            });
var format_GaresSNCF_4 = new ol.format.GeoJSON();
var features_GaresSNCF_4 = format_GaresSNCF_4.readFeatures(json_GaresSNCF_4, 
            {dataProjection: 'EPSG:4326', featureProjection: 'IGNF:LAMB93'});
var jsonSource_GaresSNCF_4 = new ol.source.Vector({
    attributions: ' ',
});
jsonSource_GaresSNCF_4.addFeatures(features_GaresSNCF_4);
var lyr_GaresSNCF_4 = new ol.layer.Vector({
                declutter: false,
                source:jsonSource_GaresSNCF_4, 
                style: style_GaresSNCF_4,
                popuplayertitle: 'Gares SNCF',
                interactive: true,
                title: '<img src="styles/legend/GaresSNCF_4.png" /> Gares SNCF'
            });

lyr_Pays_0.setVisible(true);lyr_Rgions_1.setVisible(true);lyr_Dpartements_2.setVisible(true);lyr_France_3.setVisible(true);lyr_GaresSNCF_4.setVisible(true);
var layersList = [lyr_Pays_0,lyr_Rgions_1,lyr_Dpartements_2,lyr_France_3,lyr_GaresSNCF_4];
lyr_Pays_0.set('fieldAliases', {'fid': 'fid', });
lyr_Rgions_1.set('fieldAliases', {'ID': 'ID', 'NOM_REG': 'NOM_REG', 'INSEE_REG': 'INSEE_REG', });
lyr_Dpartements_2.set('fieldAliases', {'ID': 'ID', 'NOM_DEP': 'NOM_DEP', 'INSEE_DEP': 'INSEE_DEP', 'INSEE_REG': 'INSEE_REG', });
lyr_France_3.set('fieldAliases', {'ID': 'ID', 'NOM_REG': 'NOM_REG', 'INSEE_REG': 'INSEE_REG', });
lyr_GaresSNCF_4.set('fieldAliases', {'fid': 'fid', 'Gare': 'Gare', 'Fréquantation 2024': 'Fréquantation 2024', 'Taille': 'Taille', });
lyr_Pays_0.set('fieldImages', {'fid': 'TextEdit', });
lyr_Rgions_1.set('fieldImages', {'ID': 'TextEdit', 'NOM_REG': 'TextEdit', 'INSEE_REG': 'TextEdit', });
lyr_Dpartements_2.set('fieldImages', {'ID': 'TextEdit', 'NOM_DEP': 'TextEdit', 'INSEE_DEP': 'TextEdit', 'INSEE_REG': 'TextEdit', });
lyr_France_3.set('fieldImages', {'ID': 'TextEdit', 'NOM_REG': 'TextEdit', 'INSEE_REG': 'TextEdit', });
lyr_GaresSNCF_4.set('fieldImages', {'fid': 'TextEdit', 'Gare': 'TextEdit', 'Fréquantation 2024': 'Range', 'Taille': 'TextEdit', });
lyr_Pays_0.set('fieldLabels', {'fid': 'no label', });
lyr_Rgions_1.set('fieldLabels', {'ID': 'no label', 'NOM_REG': 'no label', 'INSEE_REG': 'no label', });
lyr_Dpartements_2.set('fieldLabels', {'ID': 'no label', 'NOM_DEP': 'no label', 'INSEE_DEP': 'no label', 'INSEE_REG': 'no label', });
lyr_France_3.set('fieldLabels', {'ID': 'no label', 'NOM_REG': 'no label', 'INSEE_REG': 'no label', });
lyr_GaresSNCF_4.set('fieldLabels', {'fid': 'hidden field', 'Gare': 'header label - always visible', 'Fréquantation 2024': 'inline label - always visible', 'Taille': 'hidden field', });
lyr_GaresSNCF_4.on('precompose', function(evt) {
    evt.context.globalCompositeOperation = 'normal';
});