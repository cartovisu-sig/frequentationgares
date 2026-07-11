var size = 0;
var placement = 'point';

/*
 * V8 - Style qgis2web pour Gares SNCF, recalé sur Gares_V2.qml.
 *
 * Correction de la V5 :
 * - suppression des seuils de fréquentation ajoutés en plus du QML ;
 * - conservation stricte des seuils QML :
 *     <= 3 000 000 : visible seulement si @map_scale <= 900 000
 *     <= 10 000 000 : visible seulement si @map_scale <= 2 500 000
 *     > 10 000 000 : visible à toutes les échelles
 * - anti-chevauchement manuel : les étiquettes déjà placées deviennent des obstacles ;
 * - priorité de placement par "Fréquantation 2024" décroissante ;
 * - positions testées dans l'ordre QML : TR, TL, BR, BL, R, L, TSR, BSR ;
 * - plus on zoome, plus les étiquettes cachées par collision ont de chances d'apparaître ;
 * - V7 : obstacles un peu moins stricts et callouts reconnectés au bord de l'étiquette.
 * - V8 : callout systématique pour toutes les étiquettes affichées, y compris les petites gares, avec une longueur proportionnelle au décalage réel.
 *
 * Remarque : le champ de données exporté est "Fréquantation 2024" dans layers.js.
 * Le code accepte aussi "Fréquentation 2024" au cas où le nom serait corrigé plus tard.
 */

function gareNumber(value) {
    if (value === null || value === undefined || value === '') {
        return null;
    }
    if (typeof value === 'string') {
        value = value.replace(/\u00a0/g, '').replace(/\s/g, '').replace(',', '.');
    }
    value = Number(value);
    return isNaN(value) ? null : value;
}

function gareGetNumber(feature, fieldName) {
    return gareNumber(feature.get(fieldName));
}

function gareFrequentation(feature) {
    var f = gareGetNumber(feature, 'Fréquantation 2024');
    if (f === null) {
        f = gareGetNumber(feature, 'Fréquentation 2024');
    }
    return f || 0;
}

function gareLabelName(feature) {
    var value = feature.get('Gare');
    if (value === null || value === undefined) {
        return '';
    }
    return String(value);
}

function gareScaleFromResolution(resolution) {
    // Approximation standard qgis2web / OpenLayers : résolution / 0,28 mm.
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
    if (!feature.__gareV7Uid) {
        if (typeof ol !== 'undefined' && ol.getUid) {
            feature.__gareV7Uid = 'ol_' + ol.getUid(feature);
        } else {
            feature.__gareV7Uid = 'g_' + Math.random().toString(36).slice(2);
        }
    }
    return feature.__gareV7Uid;
}

function gareLabelSizePtFromQml(feature, resolution) {
    var freq = gareFrequentation(feature);
    var scale = gareScaleFromResolution(resolution);

    // Expression QML V2 conservée.
    if (freq <= 0) {
        return 0;
    }
    if (freq <= 3000000 && scale > 900000) {
        return 0;
    }
    if (freq <= 3000000) {
        return 7;
    }
    if (freq <= 10000000 && scale > 2500000) {
        return 0;
    }
    if (freq <= 10000000) {
        return 8;
    }
    if (freq <= 42000000) {
        return 9;
    }
    return 10;
}

function gareMarkerSizeMm(feature, resolution) {
    var qgisSize = gareGetNumber(feature, 'Taille');
    if (qgisSize === null || qgisSize <= 0) {
        qgisSize = 2;
    }

    var scale = gareScaleFromResolution(resolution);

    // Expression QML V2 du symbole.
    if (scale < 50000) {
        return qgisSize * 50000 / scale;
    }
    if (scale > 5000000) {
        return qgisSize * 5000000 / scale;
    }
    return qgisSize;
}

function gareMarkerRadiusPx(feature, resolution) {
    // QGIS/QML exprime la taille du marqueur en mm ; qgis2web exportait ~4 px de rayon.
    var sizeMm = gareMarkerSizeMm(feature, resolution);
    return Math.max(1.5, sizeMm * 2) + size;
}

function garePriorityZ(feature) {
    var freq = gareFrequentation(feature);
    if (freq <= 0) {
        return 1000;
    }
    return 1000 + Math.min(999, Math.round(Math.log(freq) / Math.LN10 * 100));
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

function garePositionOrderFromQml() {
    // QML V2 : predefinedPositionOrder="TR,TL,BR,BL,R,L,TSR,BSR".
    return ['TR', 'TL', 'BR', 'BL', 'R', 'L', 'TSR', 'BSR'];
}

function garePositionOptions(position, markerRadius, labelSizePx) {
    /*
     * QML V2 : quadOffset="5" en mm, avec ordre TR,TL,BR,BL,R,L,TSR,BSR.
     * V7 : même logique de placement, mais un peu plus resserrée pour éviter
     * les longues amorces et garder les libellés proches de leur gare.
     */
    var base = gareMmToPx(2.45);
    var dx = Math.max(markerRadius + base * 0.52, base);
    var dy = Math.max(markerRadius + labelSizePx * 0.42, base * 0.62);

    var opt = {
        offsetX: dx,
        offsetY: -dy,
        textAlign: 'left',
        textBaseline: 'bottom'
    };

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
        opt.offsetX = dx * 0.42; opt.offsetY = -dy * 0.96; opt.textAlign = 'center'; opt.textBaseline = 'bottom';
    } else if (position === 'BSR') {
        opt.offsetX = dx * 0.42; opt.offsetY = dy * 0.96; opt.textAlign = 'center'; opt.textBaseline = 'top';
    }

    return opt;
}

function gareCollisionPaddingPx(resolution) {
    /*
     * V7 : seuil d'obstacle un peu moins fort que la V6.
     * Les étiquettes restent des obstacles, mais on évite de masquer trop tôt
     * des gares qui pourraient passer visuellement sans chevauchement gênant.
     */
    var scale = gareScaleFromResolution(resolution);
    if (scale > 2500000) { return 1.6; }
    if (scale > 900000) { return 1.2; }
    if (scale > 250000) { return 0.8; }
    return 0.4;
}

function gareTextBoxPx(feature, resolution, pos, labelSizePx, paddingPx) {
    var coord = garePointCoordinate(feature);
    var text = gareLabelName(feature);
    if (!coord || !text) {
        return null;
    }

    /*
     * Coordonnées écran théoriques.
     * La translation liée au déplacement de carte est identique pour toutes les entités,
     * donc elle n'a pas d'effet sur les collisions relatives.
     */
    var anchorX = coord[0] / resolution + pos.offsetX;
    var anchorY = -coord[1] / resolution + pos.offsetY;

    // Estimation V7 plus proche du rendu réel Nunito Sans Light.
    var width = Math.max(14, text.length * labelSizePx * 0.51);
    var height = Math.max(8, labelSizePx * 1.10);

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
    return !(a.maxX <= b.minX || a.minX >= b.maxX || a.maxY <= b.minY || a.minY >= b.maxY);
}

function gareCalloutGeometry(feature, resolution, offsetX, offsetY, markerRadius) {
    var coord = garePointCoordinate(feature);
    if (!coord) {
        return null;
    }

    var distPx = Math.sqrt(offsetX * offsetX + offsetY * offsetY);

    /*
     * QML V2 : callout simple gris, attaché entre le symbole et l'étiquette.
     * V8 : on ne coupe plus les petites gares avec un seuil fixe de longueur.
     * Toutes les étiquettes affichées ont un segment ; il est seulement rogné
     * proportionnellement pour rester court et ne pas rentrer dans le symbole
     * ou dans le texte.
     */
    if (distPx < 2.5) {
        return null;
    }

    var ux = offsetX / distPx;
    var uy = offsetY / distPx;

    // Départ juste à l'extérieur du symbole, mais sans manger tout le trait des petites gares.
    var startGapPx = Math.min(markerRadius + 0.8, distPx * 0.42);

    // Arrivée légèrement avant l'étiquette, proportionnelle à la distance réelle.
    var endGapPx = Math.min(1.8, distPx * 0.16);
    var endDistPx = distPx - endGapPx;

    // Garde-fou : si l'étiquette est très proche du symbole, on force quand même un petit segment lisible.
    if (endDistPx <= startGapPx + 2.0) {
        startGapPx = Math.max(0.6, distPx * 0.30);
        endDistPx = Math.max(startGapPx + 2.0, distPx * 0.88);
    }

    var start = [
        coord[0] + ux * startGapPx * resolution,
        coord[1] - uy * startGapPx * resolution
    ];

    var end = [
        coord[0] + ux * endDistPx * resolution,
        coord[1] - uy * endDistPx * resolution
    ];

    return new ol.geom.LineString([start, end]);
}

function gareCalloutStrokeWidthPx() {
    // QML : 0,1 mm.
    return Math.max(0.32, gareMmToPx(0.1));
}

function gareGetAllFeatures() {
    if (typeof jsonSource_GaresSNCF_4 !== 'undefined' && jsonSource_GaresSNCF_4 && jsonSource_GaresSNCF_4.getFeatures) {
        return jsonSource_GaresSNCF_4.getFeatures();
    }
    if (typeof features_GaresSNCF_4 !== 'undefined' && features_GaresSNCF_4) {
        return features_GaresSNCF_4;
    }
    if (typeof lyr_GaresSNCF_4 !== 'undefined' && lyr_GaresSNCF_4 && lyr_GaresSNCF_4.getSource) {
        var source = lyr_GaresSNCF_4.getSource();
        if (source && source.getFeatures) {
            return source.getFeatures();
        }
    }
    return null;
}

var gareV7LabelCache = {
    key: null,
    selected: {},
    featureCount: -1
};

function gareCacheKey(resolution, featureCount) {
    var scale = gareScaleFromResolution(resolution);
    return Math.round(scale / 900) + '_' + featureCount;
}

function gareBuildLabelCache(resolution) {
    var features = gareGetAllFeatures();
    var featureCount = features ? features.length : 0;
    var key = gareCacheKey(resolution, featureCount);

    if (gareV7LabelCache.key === key && gareV7LabelCache.featureCount === featureCount) {
        return gareV7LabelCache;
    }

    var selected = {};
    if (!features || !features.length) {
        gareV7LabelCache = { key: key, selected: selected, featureCount: featureCount };
        return gareV7LabelCache;
    }

    var candidates = [];
    for (var i = 0; i < features.length; i++) {
        var f = features[i];
        var label = gareLabelName(f);
        var freq = gareFrequentation(f);
        var sizePt = gareLabelSizePtFromQml(f, resolution);
        var coord = garePointCoordinate(f);

        if (!label || freq <= 0 || sizePt <= 0 || !coord) {
            continue;
        }

        candidates.push({
            feature: f,
            uid: gareUid(f),
            label: label,
            freq: freq,
            sizePt: sizePt,
            sizePx: garePtToPx(sizePt),
            hash: gareHash(label)
        });
    }

    // Priorité stricte : plus la fréquentation est forte, plus l'étiquette est placée tôt.
    candidates.sort(function(a, b) {
        if (b.freq !== a.freq) {
            return b.freq - a.freq;
        }
        return a.hash - b.hash;
    });

    var boxes = [];
    var paddingPx = gareCollisionPaddingPx(resolution);
    var positions = garePositionOrderFromQml();

    for (var c = 0; c < candidates.length; c++) {
        var item = candidates[c];
        var markerRadius = gareMarkerRadiusPx(item.feature, resolution);
        var accepted = false;

        for (var p = 0; p < positions.length; p++) {
            var pos = garePositionOptions(positions[p], markerRadius, item.sizePx);
            var box = gareTextBoxPx(item.feature, resolution, pos, item.sizePx, paddingPx);
            if (!box) {
                continue;
            }

            var blocked = false;
            for (var b = 0; b < boxes.length; b++) {
                if (gareBoxesIntersect(box, boxes[b])) {
                    blocked = true;
                    break;
                }
            }

            if (!blocked) {
                selected[item.uid] = {
                    position: positions[p],
                    offsetX: pos.offsetX,
                    offsetY: pos.offsetY,
                    textAlign: pos.textAlign,
                    textBaseline: pos.textBaseline,
                    sizePt: item.sizePt,
                    sizePx: item.sizePx,
                    freq: item.freq
                };
                boxes.push(box);
                accepted = true;
                break;
            }
        }

        if (!accepted) {
            selected[item.uid] = null;
        }
    }

    gareV7LabelCache = { key: key, selected: selected, featureCount: featureCount };
    return gareV7LabelCache;
}

function gareSelectedLabelInfo(feature, resolution) {
    var cache = gareBuildLabelCache(resolution);
    return cache.selected[gareUid(feature)] || null;
}

function gareInstallLayerPriorityHooks() {
    var layer = null;
    if (typeof window !== 'undefined' && window.lyr_GaresSNCF_4) {
        layer = window.lyr_GaresSNCF_4;
    } else if (typeof lyr_GaresSNCF_4 !== 'undefined') {
        layer = lyr_GaresSNCF_4;
    }
    if (!layer) {
        return false;
    }

    /*
     * On garde la main via l'anti-chevauchement manuel.
     * Le renderOrder aide surtout à dessiner les points/labels prioritaires au-dessus,
     * sans ajouter de seuils ni de masquage natif imprévisible.
     */
    if (typeof layer.setRenderOrder === 'function') {
        layer.setRenderOrder(function(featureA, featureB) {
            return gareFrequentation(featureA) - gareFrequentation(featureB);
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
        if (gareInstallLayerPriorityHooks() || tries > 80) {
            clearInterval(timer);
        }
    }, 150);
})();

var style_GaresSNCF_4 = function(feature, resolution) {
    var freq = gareFrequentation(feature);
    var markerRadius = gareMarkerRadiusPx(feature, resolution);
    var z = garePriorityZ(feature);
    var styles = [];

    // Symbole ponctuel rose du QML.
    styles.push(new ol.style.Style({
        zIndex: z,
        image: new ol.style.Circle({
            radius: markerRadius,
            displacement: [0, 0],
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
            overflow: false
        })
    }));

    return styles;
};
