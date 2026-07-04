var size = 0;
var placement = 'point';

/*
 * Style qgis2web renforcé depuis Gares.qml.
 *
 * Ce fichier transpose autant que possible les paramètres QGIS non repris
 * automatiquement par qgis2web :
 * - taille du symbole pilotée par le champ "Taille" ;
 * - libellé sur le champ "Gare" ;
 * - taille/visibilité du libellé pilotée par "Fréquantation 2024" ;
 * - ordre de placement QGIS : TR, TL, BR, BL, R, L, TSR, BSR ;
 * - priorité forte des libellés importants via zIndex ;
 * - comportement anti-recouvrement préparé pour le declutter OpenLayers ;
 * - connecteurs/callouts simples inspirés du QML.
 *
 * Limite importante : OpenLayers/qgis2web ne possède pas le même moteur PAL
 * que QGIS. Le placement alternatif et les priorités sont donc approchés,
 * pas reproduits au pixel près. Pour que l'anti-recouvrement fonctionne,
 * la couche OpenLayers doit être en declutter:true dans le fichier layer qgis2web.
 */

function gareGetNumber(feature, fieldName) {
    var value = feature.get(fieldName);
    if (value === null || value === undefined || value === '') {
        return null;
    }
    if (typeof value === 'string') {
        value = value.replace(/\s/g, '').replace(',', '.');
    }
    value = Number(value);
    return isNaN(value) ? null : value;
}

function gareScaleFromResolution(resolution) {
    // Approximation standard qgis2web / OpenLayers : échelle = résolution / 0,28 mm.
    return resolution / 0.00028;
}

function garePtToPx(pt) {
    return pt * 96 / 72;
}

function gareMmToPx(mm) {
    return mm * 96 / 25.4;
}

function gareHash(text) {
    text = String(text || '');
    var hash = 0;
    for (var i = 0; i < text.length; i++) {
        hash = ((hash << 5) - hash) + text.charCodeAt(i);
        hash = hash & hash;
    }
    return Math.abs(hash);
}

function gareFrequentation(feature) {
    return gareGetNumber(feature, "Fréquantation 2024");
}

function gareLabelClass(feature, resolution) {
    var freq = gareFrequentation(feature);
    if (freq === null || freq <= 0) {
        return { sizePt: 0, rank: 0, freq: 0 };
    }

    var mapScale = gareScaleFromResolution(resolution);

    // Expression QML data-defined sur Size.
    if (freq <= 3000000) {
        return mapScale > 900000 ? { sizePt: 0, rank: 0, freq: freq } : { sizePt: 7, rank: 1, freq: freq };
    }
    if (freq <= 10000000) {
        return mapScale > 2500000 ? { sizePt: 0, rank: 0, freq: freq } : { sizePt: 8, rank: 2, freq: freq };
    }
    if (freq <= 42000000) {
        return { sizePt: 9, rank: 3, freq: freq };
    }
    return { sizePt: 10, rank: 4, freq: freq };
}

function gareMarkerRadius(feature) {
    // QML : SimpleMarker circle, size=2 mm par défaut, data-defined size="Taille".
    // Dans l'export initial qgis2web, 2 mm donnent environ 4 px de rayon.
    var qgisSize = gareGetNumber(feature, "Taille");
    if (qgisSize === null || qgisSize <= 0) {
        qgisSize = 2;
    }
    return Math.max(2, qgisSize * 2) + size;
}

function garePriorityZ(rank, freq) {
    // QML : priority=10. OpenLayers ne gère pas PAL, on force un zIndex fort.
    // Les fortes fréquentations passent au-dessus des petites.
    var freqPart = freq > 0 ? Math.min(99, Math.round(Math.log(freq) / Math.LN10 * 10)) : 0;
    return 1000 + (rank * 100) + freqPart;
}

function gareChoosePosition(feature, rank) {
    // QML : predefinedPositionOrder="TR,TL,BR,BL,R,L,TSR,BSR" + PreferPositionOrdering.
    // Ici on distribue les positions autorisées pour limiter les chevauchements,
    // en respectant l'ordre QGIS comme palette de positions.
    var qgisOrder = ['TR', 'TL', 'BR', 'BL', 'R', 'L', 'TSR', 'BSR'];
    var name = feature.get("Gare");
    var h = gareHash(name);

    if (rank >= 4) {
        return qgisOrder[h % 2];           // Très grandes gares : haut droit / haut gauche.
    }
    if (rank >= 3) {
        return qgisOrder[h % 4];           // Grandes gares : quadrants principaux.
    }
    return qgisOrder[h % qgisOrder.length]; // Petites/intermédiaires : toutes positions QGIS.
}

function garePositionOptions(position, markerRadius, labelSizePx) {
    // Distance assez proche de l'esprit du callout QML minLength=5 mm,
    // tout en restant lisible en web. Les positions reprennent les codes QGIS.
    var dx = Math.max(markerRadius + 12, gareMmToPx(4.5));
    var dy = Math.max(markerRadius + 8, labelSizePx * 0.9);
    var opt = {
        offsetX: dx,
        offsetY: -dy,
        textAlign: 'left',
        textBaseline: 'bottom'
    };

    if (position === 'TL') {
        opt.offsetX = -dx;
        opt.offsetY = -dy;
        opt.textAlign = 'right';
        opt.textBaseline = 'bottom';
    } else if (position === 'BR') {
        opt.offsetX = dx;
        opt.offsetY = dy;
        opt.textAlign = 'left';
        opt.textBaseline = 'top';
    } else if (position === 'BL') {
        opt.offsetX = -dx;
        opt.offsetY = dy;
        opt.textAlign = 'right';
        opt.textBaseline = 'top';
    } else if (position === 'R') {
        opt.offsetX = dx;
        opt.offsetY = 0;
        opt.textAlign = 'left';
        opt.textBaseline = 'middle';
    } else if (position === 'L') {
        opt.offsetX = -dx;
        opt.offsetY = 0;
        opt.textAlign = 'right';
        opt.textBaseline = 'middle';
    } else if (position === 'TSR') {
        opt.offsetX = dx * 0.45;
        opt.offsetY = -dy * 1.1;
        opt.textAlign = 'center';
        opt.textBaseline = 'bottom';
    } else if (position === 'BSR') {
        opt.offsetX = dx * 0.45;
        opt.offsetY = dy * 1.1;
        opt.textAlign = 'center';
        opt.textBaseline = 'top';
    }

    return opt;
}

function garePointCoordinate(feature) {
    var geom = feature.getGeometry();
    if (!geom) {
        return null;
    }
    var type = geom.getType();
    if (type === 'Point') {
        return geom.getCoordinates();
    }
    if (type === 'MultiPoint') {
        var coords = geom.getCoordinates();
        return coords && coords.length ? coords[0] : null;
    }
    // Sécurité si la géométrie n'est pas ponctuelle.
    if (geom.getClosestPoint) {
        return geom.getClosestPoint(geom.getExtent());
    }
    return null;
}

function gareCalloutGeometry(feature, resolution, offsetX, offsetY, markerRadius) {
    var coord = garePointCoordinate(feature);
    if (!coord) {
        return null;
    }

    // Conversion offset pixel -> unités carte. En OpenLayers, offsetY positif descend à l'écran,
    // donc il faut inverser le signe sur l'axe Y cartographique.
    var distPx = Math.sqrt(offsetX * offsetX + offsetY * offsetY);
    var minPx = gareMmToPx(2.5); // plus souple que les 5 mm QGIS pour que les callouts restent visibles.
    if (distPx < minPx) {
        return null;
    }

    var ux = offsetX / distPx;
    var uy = offsetY / distPx;

    var start = [
        coord[0] + ux * markerRadius * resolution,
        coord[1] - uy * markerRadius * resolution
    ];
    var end = [
        coord[0] + offsetX * resolution,
        coord[1] - offsetY * resolution
    ];
    return new ol.geom.LineString([start, end]);
}

var style_GaresSNCF_4 = function(feature, resolution) {
    var labelInfo = gareLabelClass(feature, resolution);
    var markerRadius = gareMarkerRadius(feature);
    var z = garePriorityZ(labelInfo.rank, labelInfo.freq);

    var styles = [];

    // Symbole ponctuel QML : cercle rose #CF0046, remplissage 45 %, contour 0,12 mm.
    styles.push(new ol.style.Style({
        zIndex: z,
        image: new ol.style.Circle({
            radius: markerRadius,
            displacement: [0, 0],
            declutterMode: 'obstacle',
            stroke: new ol.style.Stroke({
                color: 'rgba(207,0,70,1.0)',
                lineDash: null,
                lineCap: 'butt',
                lineJoin: 'miter',
                width: 0.45599999999999996
            }),
            fill: new ol.style.Fill({
                color: 'rgba(207,0,70,0.45098039215686275)'
            })
        })
    }));

    var gareName = feature.get("Gare");
    if (labelInfo.sizePt <= 0 || gareName === null || gareName === undefined || gareName === '') {
        return styles;
    }

    var labelText = String(gareName);
    var labelSizePx = garePtToPx(labelInfo.sizePt);
    var position = gareChoosePosition(feature, labelInfo.rank);
    var pos = garePositionOptions(position, markerRadius, labelSizePx);

    // Callout QML : simple, activé, ligne #3c3c3c, 0,1 mm.
    var calloutGeom = gareCalloutGeometry(feature, resolution, pos.offsetX, pos.offsetY, markerRadius);
    if (calloutGeom) {
        styles.push(new ol.style.Style({
            zIndex: z + 0.1,
            geometry: calloutGeom,
            stroke: new ol.style.Stroke({
                color: 'rgba(60,60,60,1.0)',
                lineDash: null,
                lineCap: 'butt',
                lineJoin: 'bevel',
                width: 0.38
            })
        }));
    }

    // Libellé QML : Nunito Sans Light/300, couleur #323232, pas de halo actif,
    // placement autour du point, overlapHandling=PreventOverlap.
    styles.push(new ol.style.Style({
        zIndex: z + 0.2,
        text: new ol.style.Text({
            text: labelText,
            font: '300 ' + labelSizePx.toFixed(1) + 'px \'Nunito Sans\', sans-serif',
            fill: new ol.style.Fill({
                color: '#323232'
            }),
            stroke: null,
            offsetX: pos.offsetX,
            offsetY: pos.offsetY,
            textAlign: pos.textAlign,
            textBaseline: pos.textBaseline,
            placement: 'point',
            overflow: false,
            declutterMode: 'declutter'
        })
    }));

    return styles;
};
