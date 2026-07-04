ol.proj.proj4.register(proj4);
//ol.proj.get("IGNF:LAMB93").setExtent([140495.437270, 6431819.362225, 1597673.043590, 7321600.378474]);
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
var format_FondFrance_1 = new ol.format.GeoJSON();
var features_FondFrance_1 = format_FondFrance_1.readFeatures(json_FondFrance_1, 
            {dataProjection: 'EPSG:4326', featureProjection: 'IGNF:LAMB93'});
var jsonSource_FondFrance_1 = new ol.source.Vector({
    attributions: ' ',
});
jsonSource_FondFrance_1.addFeatures(features_FondFrance_1);
var lyr_FondFrance_1 = new ol.layer.Vector({
                declutter: false,
                source:jsonSource_FondFrance_1, 
                style: style_FondFrance_1,
                popuplayertitle: 'Fond France',
                interactive: false,
                title: '<img src="styles/legend/FondFrance_1.png" /> Fond France'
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

lyr_Pays_0.setVisible(true);lyr_FondFrance_1.setVisible(true);lyr_Dpartements_2.setVisible(true);lyr_France_3.setVisible(true);lyr_GaresSNCF_4.setVisible(true);
var layersList = [lyr_Pays_0,lyr_FondFrance_1,lyr_Dpartements_2,lyr_France_3,lyr_GaresSNCF_4];
lyr_Pays_0.set('fieldAliases', {'iso3': 'iso3', 'status': 'status', 'color_code': 'color_code', 'name': 'name', 'continent': 'continent', 'region': 'region', 'iso_3166_1_': 'iso_3166_1_', 'french_shor': 'french_shor', });
lyr_FondFrance_1.set('fieldAliases', {'ID': 'ID', 'NOM_REG': 'NOM_REG', 'INSEE_REG': 'INSEE_REG', });
lyr_Dpartements_2.set('fieldAliases', {'ID': 'ID', 'NOM_DEP': 'NOM_DEP', 'INSEE_DEP': 'INSEE_DEP', 'INSEE_REG': 'INSEE_REG', });
lyr_France_3.set('fieldAliases', {'ID': 'ID', 'NOM_REG': 'NOM_REG', 'INSEE_REG': 'INSEE_REG', });
lyr_GaresSNCF_4.set('fieldAliases', {'fid': 'fid', 'Gare': 'Gare', 'Fréquantation 2024': 'Fréquantation 2024', 'Taille': 'Taille', 'Etiquette': 'Etiquette', });
lyr_Pays_0.set('fieldImages', {'iso3': 'TextEdit', 'status': 'TextEdit', 'color_code': 'TextEdit', 'name': 'TextEdit', 'continent': 'TextEdit', 'region': 'TextEdit', 'iso_3166_1_': 'TextEdit', 'french_shor': 'TextEdit', });
lyr_FondFrance_1.set('fieldImages', {'ID': 'TextEdit', 'NOM_REG': 'TextEdit', 'INSEE_REG': 'TextEdit', });
lyr_Dpartements_2.set('fieldImages', {'ID': 'TextEdit', 'NOM_DEP': 'TextEdit', 'INSEE_DEP': 'TextEdit', 'INSEE_REG': 'TextEdit', });
lyr_France_3.set('fieldImages', {'ID': 'TextEdit', 'NOM_REG': 'TextEdit', 'INSEE_REG': 'TextEdit', });
lyr_GaresSNCF_4.set('fieldImages', {'fid': 'TextEdit', 'Gare': 'TextEdit', 'Fréquantation 2024': 'Range', 'Taille': 'TextEdit', 'Etiquette': 'TextEdit', });
lyr_Pays_0.set('fieldLabels', {'iso3': 'no label', 'status': 'no label', 'color_code': 'no label', 'name': 'no label', 'continent': 'no label', 'region': 'no label', 'iso_3166_1_': 'no label', 'french_shor': 'no label', });
lyr_FondFrance_1.set('fieldLabels', {'ID': 'no label', 'NOM_REG': 'no label', 'INSEE_REG': 'no label', });
lyr_Dpartements_2.set('fieldLabels', {'ID': 'no label', 'NOM_DEP': 'no label', 'INSEE_DEP': 'no label', 'INSEE_REG': 'no label', });
lyr_France_3.set('fieldLabels', {'ID': 'no label', 'NOM_REG': 'no label', 'INSEE_REG': 'no label', });
lyr_GaresSNCF_4.set('fieldLabels', {'fid': 'no label', 'Gare': 'header label - always visible', 'Fréquantation 2024': 'no label', 'Taille': 'no label', 'Etiquette': 'no label', });
lyr_GaresSNCF_4.on('precompose', function(evt) {
    evt.context.globalCompositeOperation = 'normal';
});