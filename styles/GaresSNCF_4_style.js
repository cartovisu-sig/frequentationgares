var size = 0;
var placement = 'point';

/*
 * V5 - Style qgis2web enrichi depuis Gares_V2.qml.
 *
 * Correction principale par rapport à la V4 :
 * qgis2web déclare la couche Gares SNCF avec declutter:false dans layers/layers.js.
 * Selon la version OpenLayers exportée, setDeclutter() n'est pas forcément disponible
 * ou n'est pas pris en compte après création de la couche. La V5 ajoute donc un
 * anti-chevauchement manuel des étiquettes directement dans ce fichier de style.
 *
 * Comportement :
 * - les points restent tous visibles ;
 * - les étiquettes sont triées par fréquentation décroissante ;
 * - à chaque niveau de zoom, seules les étiquettes qui ne se chevauchent pas sont gardées ;
 * - plus on zoome, plus le seuil de fréquentation baisse et plus d'étiquettes apparaissent ;
 * - les positions QGIS TR, TL, BR, BL, R, L, TSR, BSR sont testées pour trouver une place libre ;
 * - les connecteurs/callouts sont encore raccourcis.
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
    // Approximation qgis2web / OpenLayers : dénominateur d'échelle = résolution / 0,28 mm.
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

function gareUid(feature) {
    if (!feature.__gareV5Uid) {
        if (typeof ol !== 'undefined' && ol.getUid) {
            feature.__gareV5Uid = 'ol_' + ol.getUid(feature);
        } else {
            feature.__gareV5Uid = 'g_' + Math.random().toString(36).slice(2);
        }
    }
    return feature.__gareV5Uid;
}

function gareFrequentation(feature) {
    return gareGetNumber(feature, 'Fréquantation 2024') || 0;
}

function gareLabelName(feature) {
    var value = feature.get('Gare');
    if (value === null || value === undefined) {
        return '';
    }
    return String(value);
}

function gareLabelSizePtFromFreq(freq) {
    // Expression QML conservée.
    if (freq <= 3000000) {
        return 7;
    }
    if (freq <= 10000000) {
        return 8;
    }
    if (freq <= 42000000) {
        return 9;
    }
    return 10;
}

function gareLabelRankFromFreq(freq) {
    if (freq <= 0) {
        return 0;
    }
    if (freq <= 3000000) {
        return 1;
    }
    if (freq <= 10000000) {
        return 2;
    }
    if (freq <= 42000000) {
        return 3;
    }
    return 4;
}

function gareMinimumFreqForScale(mapScale) {
    /*
     * Seuils volontairement plus stricts que la V4.
     * Comme le declutter qgis2web n'est pas fiable ici, on évite d'envoyer trop
     * d'étiquettes au moteur de rendu, puis on applique un second filtre par collision.
     */
    if (mapScale > 5500000) { return 42000000; }
    if (mapScale > 3500000) { return 25000000; }
    if (mapScale > 2500000) { return 16000000; }
    if (mapScale > 1800000) { return 10000000; }
    if (mapScale > 1200000) { return 6000000; }
    if (mapScale > 900000)  { return 3000000; }
    if (mapScale > 650000)  { return 1800000; }
    if (mapScale > 450000)  { return 900000; }
    if (mapScale > 300000)  { return 400000; }
    if (mapScale > 200000)  { return 180000; }
    if (mapScale > 120000)  { return 75000; }
    if (mapScale > 70000)   { return 25000; }
    return 0;
}

function gareScalePaddingPx(mapScale) {
    // Plus on est dézoomé, plus on espace les étiquettes.
    if (mapScale > 3500000) { return 34; }
    if (mapScale > 1800000) { return 28; }
    if (mapScale > 900000)  { return 23; }
    if (mapScale > 450000)  { return 18; }
    if (mapScale > 200000)  { return 13; }
    if (mapScale > 70000)   { return 9; }
    return 5;
}

function gareMarkerSizeMm(feature, resolution) {
    var qgisSize = gareGetNumber(feature, 'Taille');
    if (qgisSize === null || qgisSize <= 0) {
        qgisSize = 2;
    }
    var mapScale = gareScaleFromResolution(resolution);

    // Expression QML data-defined > symbole > size.
    if (mapScale < 50000) {
        return qgisSize * 50000 / mapScale;
    }
    if (mapScale > 5000000) {
        return qgisSize * 5000000 / mapScale;
    }
    return qgisSize;
}

function gareMarkerRadius(feature, resolution) {
    var sizeMm = gareMarkerSizeMm(feature, resolution);
    return Math.max(1.5, sizeMm * 2) + size;
}

function garePriorityZ(rank, freq) {
    var freqPart = freq > 0 ? Math.min(99, Math.round(Math.log(freq) / Math.LN10 * 10)) : 0;
    return 1000 + (rank * 100) + freqPart;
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

function garePositionOrderForFeature(feature, rank) {
    // QML : predefinedPositionOrder="TR,TL,BR,BL,R,L,TSR,BSR".
    // En V5, on teste réellement plusieurs positions avant de renoncer.
    var base = ['TR', 'TL', 'BR', 'BL', 'R', 'L', 'TSR', 'BSR'];
    var name = gareLabelName(feature);
    var h = gareHash(name);

    // Rotation légère pour éviter que toutes les gares tentent exactement le même quadrant,
    // tout en gardant TR/TL très favorisés pour les grandes gares.
    if (rank >= 4) {
        return (h % 2 === 0) ? ['TR', 'TL', 'BR', 'BL', 'R', 'L', 'TSR', 'BSR']
                             : ['TL', 'TR', 'BL', 'BR', 'L', 'R', 'TSR', 'BSR'];
    }
    if (rank >= 3) {
        var start = h % 4;
        return base.slice(start, 4).concat(base.slice(0, start)).concat(['R', 'L', 'TSR', 'BSR']);
    }
    var shift = h % base.length;
    return base.slice(shift).concat(base.slice(0, shift));
}

function garePositionOptions(position, markerRadius, labelSizePx) {
    // QML : quadOffset 5 mm. V5 : plus compact pour réduire les connecteurs.
    var qgisQuadOffsetPx = gareMmToPx(2.6);
    var dx = Math.max(markerRadius + qgisQuadOffsetPx * 0.50, qgisQuadOffsetPx);
    var dy = Math.max(markerRadius + labelSizePx * 0.48, qgisQuadOffsetPx * 0.70);
    var opt = { offsetX: dx, offsetY: -dy, textAlign: 'left', textBaseline: 'bottom' };

    if (position === 'TL') {
        opt.offsetX = -dx; opt.offsetY = -dy; opt.textAlign = 'right'; opt.textBaseline = 'bottom';
    } else if (position === 'BR') {
        opt.offsetX = dx; opt.offsetY = dy; opt.textAlign = 'left'; opt.textBaseline = 'top';
    } else if (position === 'BL') {
        opt.offsetX = -dx; opt.offsetY = dy; opt.textAlign = 'right'; opt.textBaseline = 'top';
    } else if (position === 'R') {
        opt.offsetX = dx; opt.offsetY = 0; opt.textAlign = 'left'; opt.textBaseline = 'middle';
    } else if (position === 'L') {
        opt.offsetX = -dx; opt.offsetY = 0; opt.textAlign = 'right'; opt.textBaseline = 'middle';
    } else if (position === 'TSR') {
        opt.offsetX = dx * 0.45; opt.offsetY = -dy * 1.05; opt.textAlign = 'center'; opt.textBaseline = 'bottom';
    } else if (position === 'BSR') {
        opt.offsetX = dx * 0.45; opt.offsetY = dy * 1.05; opt.textAlign = 'center'; opt.textBaseline = 'top';
    }
    return opt;
}

function gareTextBoxPx(feature, resolution, pos, labelSizePx, paddingPx) {
    var coord = garePointCoordinate(feature);
    if (!coord) {
        return null;
    }
    var text = gareLabelName(feature);
    if (!text) {
        return null;
    }

    // Repère écran théorique. La translation réelle de la carte n'importe pas pour les collisions.
    var anchorX = coord[0] / resolution + pos.offsetX;
    var anchorY = -coord[1] / resolution + pos.offsetY;

    // Estimation volontairement prudente de la boîte du texte.
    var width = Math.max(18, text.length * labelSizePx * 0.50);
    var height = Math.max(10, labelSizePx * 1.22);

    var minX, maxX, minY, maxY;
    if (pos.textAlign === 'right') {
        minX = anchorX - width;
        maxX = anchorX;
    } else if (pos.textAlign === 'center') {
        minX = anchorX - width / 2;
        maxX = anchorX + width / 2;
    } else {
        minX = anchorX;
        maxX = anchorX + width;
    }

    if (pos.textBaseline === 'top') {
        minY = anchorY;
        maxY = anchorY + height;
    } else if (pos.textBaseline === 'bottom') {
        minY = anchorY - height;
        maxY = anchorY;
    } else {
        minY = anchorY - height / 2;
        maxY = anchorY + height / 2;
    }

    return {
        minX: minX - paddingPx,
        minY: minY - paddingPx,
        maxX: maxX + paddingPx,
        maxY: maxY + paddingPx
    };
}

function gareBoxesIntersect(a, b) {
    return !(a.maxX < b.minX || a.minX > b.maxX || a.maxY < b.minY || a.minY > b.maxY);
}

function gareCalloutGeometry(feature, resolution, offsetX, offsetY, markerRadius) {
    var coord = garePointCoordinate(feature);
    if (!coord) {
        return null;
    }
    var distPx = Math.sqrt(offsetX * offsetX + offsetY * offsetY);
    var minPx = gareMmToPx(3.0);
    if (distPx < minPx) {
        return null;
    }
    var ux = offsetX / distPx;
    var uy = offsetY / distPx;
    var start = [
        coord[0] + ux * markerRadius * resolution,
        coord[1] - uy * markerRadius * resolution
    ];

    // V5 : segment nettement plus court que V4.
    var segmentFactor = 0.48;
    var end = [
        coord[0] + offsetX * segmentFactor * resolution,
        coord[1] - offsetY * segmentFactor * resolution
    ];
    return new ol.geom.LineString([start, end]);
}

function gareCalloutStrokeWidthPx() {
    return Math.max(0.32, gareMmToPx(0.1));
}

var gareV5LabelCache = {
    key: null,
    selected: {},
    resolution: null
};

function gareGetAllFeatures() {
    if (typeof jsonSource_GaresSNCF_4 !== 'undefined' && jsonSource_GaresSNCF_4 && jsonSource_GaresSNCF_4.getFeatures) {
        return jsonSource_GaresSNCF_4.getFeatures();
    }
    if (typeof features_GaresSNCF_4 !== 'undefined' && features_GaresSNCF_4) {
        return features_GaresSNCF_4;
    }
    if (typeof lyr_GaresSNCF_4 !== 'undefined' && lyr_GaresSNCF_4 && lyr_GaresSNCF_4.getSource) {
        var src = lyr_GaresSNCF_4.getSource();
        if (src && src.getFeatures) {
            return src.getFeatures();
        }
    }
    return null;
}

function gareCacheKeyFromResolution(resolution) {
    var scale = gareScaleFromResolution(resolution);
    // Regroupement par petit palier pour éviter de recalculer à chaque micro-mouvement.
    return String(Math.round(scale / 2500));
}

function gareBuildManualDeclutterCache(resolution) {
    var key = gareCacheKeyFromResolution(resolution);
    if (gareV5LabelCache.key === key) {
        return gareV5LabelCache;
    }

    var features = gareGetAllFeatures();
    var selected = {};
    if (!features || !features.length) {
        gareV5LabelCache = { key: key, selected: selected, resolution: resolution };
        return gareV5LabelCache;
    }

    var mapScale = gareScaleFromResolution(resolution);
    var minFreq = gareMinimumFreqForScale(mapScale);
    var paddingPx = gareScalePaddingPx(mapScale);

    var candidates = [];
    for (var i = 0; i < features.length; i++) {
        var f = features[i];
        var freq = gareFrequentation(f);
        var label = gareLabelName(f);
        if (!label || freq <= 0 || freq < minFreq) {
            continue;
        }
        var coord = garePointCoordinate(f);
        if (!coord) {
            continue;
        }
        var rank = gareLabelRankFromFreq(freq);
        candidates.push({
            feature: f,
            uid: gareUid(f),
            freq: freq,
            rank: rank,
            label: label,
            hash: gareHash(label)
        });
    }

    candidates.sort(function(a, b) {
        if (b.freq !== a.freq) { return b.freq - a.freq; }
        return a.hash - b.hash;
    });

    var boxes = [];
    for (var c = 0; c < candidates.length; c++) {
        var item = candidates[c];
        var markerRadius = gareMarkerRadius(item.feature, resolution);
        var sizePt = gareLabelSizePtFromFreq(item.freq);
        var sizePx = garePtToPx(sizePt);
        var positions = garePositionOrderForFeature(item.feature, item.rank);
        var accepted = false;

        for (var p = 0; p < positions.length; p++) {
            var pos = garePositionOptions(positions[p], markerRadius, sizePx);
            var box = gareTextBoxPx(item.feature, resolution, pos, sizePx, paddingPx);
            if (!box) {
                continue;
            }

            var collision = false;
            for (var b = 0; b < boxes.length; b++) {
                if (gareBoxesIntersect(box, boxes[b])) {
                    collision = true;
                    break;
                }
            }

            if (!collision) {
                selected[item.uid] = {
                    position: positions[p],
                    offsetX: pos.offsetX,
                    offsetY: pos.offsetY,
                    textAlign: pos.textAlign,
                    textBaseline: pos.textBaseline,
                    sizePt: sizePt,
                    sizePx: sizePx,
                    rank: item.rank,
                    freq: item.freq
                };
                boxes.push(box);
                accepted = true;
                break;
            }
        }

        // Si aucune position ne passe, l'étiquette reste cachée à ce zoom.
        if (!accepted) {
            selected[item.uid] = null;
        }
    }

    gareV5LabelCache = { key: key, selected: selected, resolution: resolution };
    return gareV5LabelCache;
}

function gareSelectedLabelInfo(feature, resolution) {
    var cache = gareBuildManualDeclutterCache(resolution);
    var info = cache.selected[gareUid(feature)];
    return info || null;
}

function gareSortPriority(feature) {
    return gareFrequentation(feature);
}

function gareInstallV5LayerHooks() {
    // qgis2web nomme la couche lyr_GaresSNCF_4, pas layer_GaresSNCF_4.
    var layer = null;
    if (typeof window !== 'undefined' && window.lyr_GaresSNCF_4) {
        layer = window.lyr_GaresSNCF_4;
    } else if (typeof lyr_GaresSNCF_4 !== 'undefined') {
        layer = lyr_GaresSNCF_4;
    }
    if (!layer) {
        return false;
    }

    // On tente quand même le declutter natif si la version OpenLayers le supporte.
    if (typeof layer.setDeclutter === 'function') {
        layer.setDeclutter(true);
    }
    if (typeof layer.set === 'function') {
        layer.set('declutter', true);
    }
    if (typeof layer.setRenderOrder === 'function') {
        layer.setRenderOrder(function(featureA, featureB) {
            return gareSortPriority(featureB) - gareSortPriority(featureA);
        });
    }
    if (typeof layer.changed === 'function') {
        layer.changed();
    }
    return true;
}

(function() {
    var tries = 0;
    var timer = setInterval(function() {
        tries += 1;
        if (gareInstallV5LayerHooks() || tries > 80) {
            clearInterval(timer);
        }
    }, 150);
})();

var style_GaresSNCF_4 = function(feature, resolution) {
    var freq = gareFrequentation(feature);
    var rank = gareLabelRankFromFreq(freq);
    var markerRadius = gareMarkerRadius(feature, resolution);
    var z = garePriorityZ(rank, freq);
    var styles = [];

    // Symbole QML : cercle rose, contour rose, taille dynamique selon "Taille".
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

    var labelInfo = gareSelectedLabelInfo(feature, resolution);
    var gareName = gareLabelName(feature);
    if (!labelInfo || !gareName) {
        return styles;
    }

    var calloutGeom = gareCalloutGeometry(feature, resolution, labelInfo.offsetX, labelInfo.offsetY, markerRadius);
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

    styles.push(new ol.style.Style({
        zIndex: z + 0.2,
        text: new ol.style.Text({
            text: gareName,
            font: '300 ' + labelInfo.sizePx.toFixed(1) + 'px \'Nunito Sans\', sans-serif',
            fill: new ol.style.Fill({ color: '#323232' }),
            stroke: null,
            offsetX: labelInfo.offsetX,
            offsetY: labelInfo.offsetY,
            textAlign: labelInfo.textAlign,
            textBaseline: labelInfo.textBaseline,
            placement: 'point',
            overflow: false,
            declutterMode: 'declutter'
        })
    }));

    return styles;
};
