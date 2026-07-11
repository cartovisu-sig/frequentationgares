var size = 0;
var placement = 'point';

/*
 * V3 - Style qgis2web enrichi depuis Gares_V2.qml.
 *
 * Objectif : conserver au maximum les réglages QGIS non repris par défaut
 * dans l'export qgis2web :
 * - symbole ponctuel rose avec taille dynamique selon le champ "Taille" ;
 * - gel relatif de la taille des points entre 1:50 000 et 1:5 000 000 ;
 * - taille et visibilité des étiquettes selon "Fréquantation 2024" ;
 * - police Nunito Sans Light/300, couleur #323232, sans halo actif ;
 * - placement préférentiel QGIS : TR, TL, BR, BL, R, L, TSR, BSR ;
 * - approximation des priorités/anti-superpositions via zIndex et declutter ;
 * - connecteurs/callouts simples gris, proches du QML.
 *
 * Limites : OpenLayers/qgis2web ne reproduit pas exactement le moteur PAL de QGIS.
 * Les placements alternatifs, PreventOverlap, obstacleFactor et priority sont donc
 * approximés. Pour améliorer l'anti-recouvrement, la couche doit aussi être en
 * declutter:true dans le fichier layers qgis2web.
 */

function gareGetNumber(feature, fieldName) {
    var value = feature.get(fieldName);
    if (value === null || value === undefined || value === '') {
        return null;
    }
    if (typeof value === 'string') {
        value = value.replace(/\u00a0/g, '').replace(/\s/g, '').replace(',', '.');
    }
    value = Number(value);
    return isNaN(value) ? null : value;
}

function gareScaleFromResolution(resolution) {
    // Approximation standard Web/OpenLayers : scale denominator = resolution / 0.28 mm.
    // En EPSG:3857, cela correspond à resolution * 3571.428571.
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
    // Champ exact du QML.
    return gareGetNumber(feature, "Fréquantation 2024");
}

function gareLabelInfo(feature, resolution) {
    var freq = gareFrequentation(feature);
    if (freq === null || freq <= 0) {
        return { sizePt: 0, rank: 0, freq: 0 };
    }

    var mapScale = gareScaleFromResolution(resolution);

    // Expression QML data-defined > label Size.
    if (freq <= 3000000) {
        if (mapScale > 900000) {
            return { sizePt: 0, rank: 0, freq: freq };
        }
        return { sizePt: 7, rank: 1, freq: freq };
    }

    if (freq <= 10000000) {
        if (mapScale > 2500000) {
            return { sizePt: 0, rank: 0, freq: freq };
        }
        return { sizePt: 8, rank: 2, freq: freq };
    }

    if (freq <= 42000000) {
        return { sizePt: 9, rank: 3, freq: freq };
    }

    return { sizePt: 10, rank: 4, freq: freq };
}

function gareMarkerSizeMm(feature, resolution) {
    var qgisSize = gareGetNumber(feature, "Taille");
    if (qgisSize === null || qgisSize <= 0) {
        qgisSize = 2; // valeur QML par défaut, en mm.
    }

    var mapScale = gareScaleFromResolution(resolution);

    // Expression QML data-defined > symbole > size :
    // CASE
    //   WHEN @map_scale < 50000 THEN "Taille" * 50000 / @map_scale
    //   WHEN @map_scale > 5000000 THEN "Taille" * 5000000 / @map_scale
    //   ELSE "Taille"
    // END
    if (mapScale < 50000) {
        return qgisSize * 50000 / mapScale;
    }
    if (mapScale > 5000000) {
        return qgisSize * 5000000 / mapScale;
    }
    return qgisSize;
}

function gareMarkerRadius(feature, resolution) {
    // Dans l'export qgis2web initial, un symbole QGIS de 2 mm correspondait
    // à un rayon d'environ 4 px. On conserve donc ce facteur pour rester
    // cohérent avec l'export web.
    var sizeMm = gareMarkerSizeMm(feature, resolution);
    return Math.max(1.5, sizeMm * 2) + size;
}

function garePriorityZ(rank, freq) {
    // QML : priority="10", obstacle="1", obstacleFactor="2".
    // OpenLayers ne sait pas reproduire PAL ; on force une hiérarchie visuelle.
    var freqPart = freq > 0 ? Math.min(99, Math.round(Math.log(freq) / Math.LN10 * 10)) : 0;
    return 1000 + (rank * 100) + freqPart;
}

function gareChoosePosition(feature, rank) {
    // QML : predefinedPositionOrder="TR,TL,BR,BL,R,L,TSR,BSR"
    // avec prioritization="PreferPositionOrdering".
    // OpenLayers ne teste pas automatiquement toutes les positions : on choisit
    // une position stable par gare, en gardant les plus grandes gares dans les
    // positions les plus prioritaires.
    var order = ['TR', 'TL', 'BR', 'BL', 'R', 'L', 'TSR', 'BSR'];
    var name = feature.get("Gare");
    var h = gareHash(name);

    if (rank >= 4) {
        return order[h % 2];       // très grandes gares : TR/TL.
    }
    if (rank >= 3) {
        return order[h % 4];       // grandes gares : quadrants principaux.
    }
    if (rank >= 2) {
        return order[h % 6];       // intermédiaires : ajoute droite/gauche.
    }
    return order[h % order.length];
}

function garePositionOptions(position, markerRadius, labelSizePx) {
    // QML : quadOffset="5" en mm. En web, 5 mm donnent environ 19 px.
    // On ajoute le rayon du point pour placer l'étiquette à l'extérieur.
    var qgisQuadOffsetPx = gareMmToPx(5);
    var dx = Math.max(markerRadius + qgisQuadOffsetPx * 0.65, qgisQuadOffsetPx);
    var dy = Math.max(markerRadius + labelSizePx * 0.75, qgisQuadOffsetPx * 0.75);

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
        opt.offsetY = -dy * 1.15;
        opt.textAlign = 'center';
        opt.textBaseline = 'bottom';
    } else if (position === 'BSR') {
        opt.offsetX = dx * 0.45;
        opt.offsetY = dy * 1.15;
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
    if (geom.getClosestPoint) {
        var extent = geom.getExtent();
        return geom.getClosestPoint([
            (extent[0] + extent[2]) / 2,
            (extent[1] + extent[3]) / 2
        ]);
    }
    return null;
}

function gareCalloutGeometry(feature, resolution, offsetX, offsetY, markerRadius) {
    var coord = garePointCoordinate(feature);
    if (!coord) {
        return null;
    }

    var distPx = Math.sqrt(offsetX * offsetX + offsetY * offsetY);
    var minPx = gareMmToPx(5); // QML : minLength="5" minLengthUnit="MM".
    if (distPx < minPx) {
        return null;
    }

    var ux = offsetX / distPx;
    var uy = offsetY / distPx;

    // offsetY positif descend à l'écran ; en coordonnées carte il faut inverser Y.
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

function gareCalloutStrokeWidthPx() {
    // QML : line_width="0.1" MM.
    return Math.max(0.35, gareMmToPx(0.1));
}

var style_GaresSNCF_4 = function(feature, resolution) {
    var labelInfo = gareLabelInfo(feature, resolution);
    var markerRadius = gareMarkerRadius(feature, resolution);
    var z = garePriorityZ(labelInfo.rank, labelInfo.freq);

    var styles = [];

    // Symbole QML : cercle, fill rgba(207,0,70,0.45), contour rgba(207,0,70,1), 0.12 mm.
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

    // Callout QML : simple, enabled=1, line_color 60,60,60, line_width 0.1 mm.
    var calloutGeom = gareCalloutGeometry(feature, resolution, pos.offsetX, pos.offsetY, markerRadius);
    if (calloutGeom) {
        styles.push(new ol.style.Style({
            zIndex: z + 0.1,
            geometry: calloutGeom,
            stroke: new ol.style.Stroke({
                color: 'rgba(60,60,60,1.0)',
                lineDash: null,
                lineCap: 'square',
                lineJoin: 'bevel',
                width: gareCalloutStrokeWidthPx()
            })
        }));
    }

    // Libellé QML : fieldName="Gare", Nunito Sans Light/300, couleur 50,50,50,
    // bufferDraw="0", overlapHandling="PreventOverlap", priority="10".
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
