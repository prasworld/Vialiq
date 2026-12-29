import { r as r$1, i, b, A } from './iframe-l486jnTO.js';
import { V as ViElement, t, n } from './vi-element-GsgJXLAF.js';
import { r } from './state-64-hO1eD.js';
import { e as e$1 } from './query-CHb9Ft_d.js';
import { e } from './class-map-CyMcwMt2.js';
import { o } from './style-map-BBIVpHmn.js';
import { v as virtualize } from './virtualize-Cic_i4wB.js';
import './vi-skeleton-BLT6jcBZ.js';
import './vi-spin-B2SJRdYF.js';
import './vi-badge-Eyn3FGcb.js';
import './vi-button-CUH-B0CV.js';
import './vi-kebab-menu-X0DZMbuL.js';
import './vi-tag-BVCGwgWF.js';
import './preload-helper-D5QYaGzd.js';
import './base-Cl6v8-BZ.js';
import './directive-BKuZRRPO.js';
import './repeat-CCosFJoy.js';
import './focusable-mixin-DkKvOjpm.js';
import './vi-divider-B8KaTnLc.js';
import './vi-dropdown-USDXPMkR.js';
import './vi-popover-MdfdBG05.js';
import './floating-ui.dom-zHt8G71M.js';
import './vi-icon-CWPmeyED.js';
import './registry-CeXOZkT9.js';
import './vi-menu-item-Dt7jlroC.js';
import './check-D9SDO18H.js';
import './x-3JmBhc9n.js';

const DEFAULT_INFINITE_SCROLL_CONFIG = {
    enabled: false,
    offset: 120,
    page: 1,
    pageSize: 20,
    hasMore: true,
    loading: false,
    direction: 'down',
    debounceMs: 100
};

const listStyles = "@charset \"UTF-8\";@layer reset,components,utilities;:root[data-theme=light],[data-theme=light]{color-scheme:light}:root[data-theme=dark],[data-theme=dark]{color-scheme:dark}@layer utilities{.vi-scrollbar{scrollbar-width:thin;scrollbar-color:var(--vi-scrollbar-thumb, var(--vi-color-grey-400, #bdbdbd)) var(--vi-scrollbar-track, transparent)}.vi-scrollbar::-webkit-scrollbar{width:var(--vi-scrollbar-size, 8px);height:var(--vi-scrollbar-size, 8px)}.vi-scrollbar::-webkit-scrollbar-track{background:var(--vi-scrollbar-track, transparent)}.vi-scrollbar::-webkit-scrollbar-thumb{background-color:var(--vi-scrollbar-thumb, var(--vi-color-grey-400, #bdbdbd));border-radius:var(--vi-border-radius-full, var(--vi-border-radius-full, 9999px));border:2px solid transparent;background-clip:content-box}.vi-scrollbar::-webkit-scrollbar-thumb:hover{background-color:var(--vi-scrollbar-thumb-hover, var(--vi-color-grey-600, #757575))}}:root[data-theme=dark],:root[data-theme=dark] *,[data-theme=dark],[data-theme=dark] *{scrollbar-width:thin;scrollbar-color:var(--vi-scrollbar-thumb, var(--vi-border-03, #e0e0e0)) var(--vi-scrollbar-track, transparent)}@layer components{.vi-list{display:flex;flex-direction:column;box-sizing:border-box;width:100%;background-color:var(--vi-list-bg, var(--vi-layer-01, #ffffff));color:var(--vi-list-color, var(--vi-text-primary, #111827));font-family:var(--vi-list-font-family, var(--vi-font-family-base, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif));font-size:var(--vi-list-font-size, var(--vi-font-size-base, .875rem));line-height:var(--vi-line-height-normal, 1.5715);border-radius:var(--vi-list-border-radius, var(--vi-border-radius-lg, 8px));overflow:hidden}.vi-list--bordered{border:var(--vi-border-width-thin, 1px) solid var(--vi-list-border-color, var(--vi-border-02, #eeeeee))}.vi-list__header,.vi-list__footer{padding:var(--vi-list-header-padding, var(--vi-spacing-sm, .75rem) var(--vi-spacing-md, 1rem));background-color:var(--vi-list-header-bg, var(--vi-layer-02, #f3f4f6));color:var(--vi-list-header-color, var(--vi-text-primary, #111827));font-weight:var(--vi-font-weight-semibold, 600);font-size:var(--vi-font-size-sm, .8125rem);flex-shrink:0}.vi-list__header{border-bottom:var(--vi-border-width-thin, 1px) solid var(--vi-list-border-color, var(--vi-border-02, #eeeeee))}.vi-list__footer{border-top:var(--vi-border-width-thin, 1px) solid var(--vi-list-border-color, var(--vi-border-02, #eeeeee));font-weight:var(--vi-font-weight-normal, 400);color:var(--vi-text-secondary, #4b5563)}.vi-list__body{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:var(--vi-scrollbar-thumb, var(--vi-color-grey-400, #bdbdbd)) var(--vi-scrollbar-track, transparent)}.vi-list__body::-webkit-scrollbar{width:var(--vi-scrollbar-size, 8px);height:var(--vi-scrollbar-size, 8px)}.vi-list__body::-webkit-scrollbar-track{background:var(--vi-scrollbar-track, transparent)}.vi-list__body::-webkit-scrollbar-thumb{background-color:var(--vi-scrollbar-thumb, var(--vi-color-grey-400, #bdbdbd));border-radius:var(--vi-border-radius-full, var(--vi-border-radius-full, 9999px));border:2px solid transparent;background-clip:content-box}.vi-list__body::-webkit-scrollbar-thumb:hover{background-color:var(--vi-scrollbar-thumb-hover, var(--vi-color-grey-600, #757575))}.vi-list__items{display:flex;flex-direction:column;list-style:none;margin:0;padding:0}.vi-list--grid .vi-list__items{display:grid;grid-template-columns:repeat(var(--vi-list-grid-columns, 3),minmax(0,1fr));gap:var(--vi-list-grid-gap, var(--vi-spacing-md, 1rem));padding:var(--vi-list-grid-padding, var(--vi-spacing-md, 1rem))}.vi-list__loading,.vi-list__empty,.vi-list__load-more{display:flex;align-items:center;justify-content:center;padding:var(--vi-spacing-lg, 1.5rem) var(--vi-spacing-md, 1rem);color:var(--vi-text-secondary, #4b5563);font-size:var(--vi-font-size-sm, .8125rem)}.vi-list__loading-inline{display:flex;align-items:center;justify-content:center;gap:var(--vi-spacing-xs, .5rem);padding:var(--vi-spacing-sm, .75rem) var(--vi-spacing-md, 1rem);color:var(--vi-text-secondary, #4b5563);font-size:var(--vi-font-size-xs, .75rem);flex-shrink:0}.vi-list__skeleton-group{display:flex;flex-direction:column;gap:var(--vi-spacing-sm, .75rem);padding:var(--vi-spacing-md, 1rem)}.vi-list-item{display:flex;align-items:center;justify-content:space-between;gap:var(--vi-list-item-gap, var(--vi-spacing-md, 1rem));box-sizing:border-box;padding:var(--vi-list-item-padding, var(--vi-spacing-sm, .75rem) var(--vi-spacing-md, 1rem));background-color:var(--vi-list-item-bg, transparent);color:var(--vi-list-item-color, var(--vi-text-primary, #111827));transition:background-color .15s ease,border-color .15s ease}.vi-list-item--sm{padding:var(--vi-list-item-padding-sm, var(--vi-spacing-xs, .5rem) var(--vi-spacing-sm, .75rem))}.vi-list-item--lg{padding:var(--vi-list-item-padding-lg, var(--vi-spacing-md, 1rem) var(--vi-spacing-lg, 1.5rem))}.vi-list-item--clickable{cursor:pointer}.vi-list-item--clickable:hover:not(.vi-list-item--disabled){background-color:var(--vi-list-item-hover-bg, var(--vi-layer-hover-01, #f3f4f6))}.vi-list-item--clickable:focus-visible{outline:var(--vi-border-width-base, 2px) solid var(--vi-focus, var(--vi-focus, #3676d0));outline-offset:-2px}.vi-list-item--selected{background-color:var(--vi-list-item-selected-bg, var(--vi-bg-info, #e3f2fd))}.vi-list-item--selected.vi-list-item--clickable:hover:not(.vi-list-item--disabled){background-color:var(--vi-list-item-selected-bg, var(--vi-bg-info, #e3f2fd));filter:brightness(.96)}.vi-list-item--disabled{opacity:.45;cursor:not-allowed;pointer-events:none}.vi-list-item__content{display:flex;flex-direction:column;flex:1 1 auto;min-width:0}.vi-list-item__extra{display:flex;align-items:center;flex-shrink:0;color:var(--vi-text-secondary, #4b5563)}.vi-list-item__actions{display:flex;align-items:center;gap:var(--vi-spacing-xs, .5rem);flex-shrink:0}.vi-list-item-meta{display:flex;align-items:flex-start;gap:var(--vi-list-item-meta-gap, var(--vi-spacing-sm, .75rem));min-width:0;width:100%}.vi-list-item-meta__avatar{display:flex;align-items:center;justify-content:center;flex-shrink:0}.vi-list-item-meta__content{display:flex;flex-direction:column;gap:.125rem;flex:1 1 auto;min-width:0}.vi-list-item-meta__title{font-size:var(--vi-list-item-meta-title-size, var(--vi-font-size-base, .875rem));font-weight:var(--vi-font-weight-medium, 500);color:var(--vi-list-item-meta-title-color, var(--vi-text-primary, #111827));line-height:var(--vi-line-height-tight, 1.2)}.vi-list-item-meta__description{font-size:var(--vi-list-item-meta-description-size, var(--vi-font-size-sm, .8125rem));color:var(--vi-list-item-meta-description-color, var(--vi-text-secondary, #4b5563));line-height:var(--vi-line-height-normal, 1.5715)}@media(prefers-reduced-motion:reduce){.vi-list-item{transition:none}}}:host{display:block;width:100%;height:var(--vi-list-height, auto);box-sizing:border-box}:host([hidden]){display:none!important}.vi-list{height:100%}.vi-list__items{position:relative;width:100%;flex-shrink:0}[hidden]{display:none!important}";

function applyDecs2203RFactory$2() {
    function createAddInitializerMethod(initializers, decoratorFinishedRef) {
        return function addInitializer(initializer) {
            assertNotFinished(decoratorFinishedRef, "addInitializer");
            assertCallable(initializer, "An initializer");
            initializers.push(initializer);
        };
    }
    function memberDec(dec, name, desc, initializers, kind, isStatic, isPrivate, metadata, value) {
        var kindStr;
        switch(kind){
            case 1:
                kindStr = "accessor";
                break;
            case 2:
                kindStr = "method";
                break;
            case 3:
                kindStr = "getter";
                break;
            case 4:
                kindStr = "setter";
                break;
            default:
                kindStr = "field";
        }
        var ctx = {
            kind: kindStr,
            name: isPrivate ? "#" + name : name,
            static: isStatic,
            private: isPrivate,
            metadata: metadata
        };
        var decoratorFinishedRef = {
            v: false
        };
        ctx.addInitializer = createAddInitializerMethod(initializers, decoratorFinishedRef);
        var get, set;
        if (kind === 0) {
            if (isPrivate) {
                get = desc.get;
                set = desc.set;
            } else {
                get = function() {
                    return this[name];
                };
                set = function(v) {
                    this[name] = v;
                };
            }
        } else if (kind === 2) {
            get = function() {
                return desc.value;
            };
        } else {
            if (kind === 1 || kind === 3) {
                get = function() {
                    return desc.get.call(this);
                };
            }
            if (kind === 1 || kind === 4) {
                set = function(v) {
                    desc.set.call(this, v);
                };
            }
        }
        ctx.access = get && set ? {
            get: get,
            set: set
        } : get ? {
            get: get
        } : {
            set: set
        };
        try {
            return dec(value, ctx);
        } finally{
            decoratorFinishedRef.v = true;
        }
    }
    function assertNotFinished(decoratorFinishedRef, fnName) {
        if (decoratorFinishedRef.v) {
            throw new Error("attempted to call " + fnName + " after decoration was finished");
        }
    }
    function assertCallable(fn, hint) {
        if (typeof fn !== "function") {
            throw new TypeError(hint + " must be a function");
        }
    }
    function assertValidReturnValue(kind, value) {
        var type = typeof value;
        if (kind === 1) {
            if (type !== "object" || value === null) {
                throw new TypeError("accessor decorators must return an object with get, set, or init properties or void 0");
            }
            if (value.get !== undefined) {
                assertCallable(value.get, "accessor.get");
            }
            if (value.set !== undefined) {
                assertCallable(value.set, "accessor.set");
            }
            if (value.init !== undefined) {
                assertCallable(value.init, "accessor.init");
            }
        } else if (type !== "function") {
            var hint;
            if (kind === 0) {
                hint = "field";
            } else if (kind === 10) {
                hint = "class";
            } else {
                hint = "method";
            }
            throw new TypeError(hint + " decorators must return a function or void 0");
        }
    }
    function applyMemberDec(ret, base, decInfo, name, kind, isStatic, isPrivate, initializers, metadata) {
        var decs = decInfo[0];
        var desc, init, value;
        if (isPrivate) {
            if (kind === 0 || kind === 1) {
                desc = {
                    get: decInfo[3],
                    set: decInfo[4]
                };
            } else if (kind === 3) {
                desc = {
                    get: decInfo[3]
                };
            } else if (kind === 4) {
                desc = {
                    set: decInfo[3]
                };
            } else {
                desc = {
                    value: decInfo[3]
                };
            }
        } else if (kind !== 0) {
            desc = Object.getOwnPropertyDescriptor(base, name);
        }
        if (kind === 1) {
            value = {
                get: desc.get,
                set: desc.set
            };
        } else if (kind === 2) {
            value = desc.value;
        } else if (kind === 3) {
            value = desc.get;
        } else if (kind === 4) {
            value = desc.set;
        }
        var newValue, get, set;
        if (typeof decs === "function") {
            newValue = memberDec(decs, name, desc, initializers, kind, isStatic, isPrivate, metadata, value);
            if (newValue !== void 0) {
                assertValidReturnValue(kind, newValue);
                if (kind === 0) {
                    init = newValue;
                } else if (kind === 1) {
                    init = newValue.init;
                    get = newValue.get || value.get;
                    set = newValue.set || value.set;
                    value = {
                        get: get,
                        set: set
                    };
                } else {
                    value = newValue;
                }
            }
        } else {
            for(var i = decs.length - 1; i >= 0; i--){
                var dec = decs[i];
                newValue = memberDec(dec, name, desc, initializers, kind, isStatic, isPrivate, metadata, value);
                if (newValue !== void 0) {
                    assertValidReturnValue(kind, newValue);
                    var newInit;
                    if (kind === 0) {
                        newInit = newValue;
                    } else if (kind === 1) {
                        newInit = newValue.init;
                        get = newValue.get || value.get;
                        set = newValue.set || value.set;
                        value = {
                            get: get,
                            set: set
                        };
                    } else {
                        value = newValue;
                    }
                    if (newInit !== void 0) {
                        if (init === void 0) {
                            init = newInit;
                        } else if (typeof init === "function") {
                            init = [
                                init,
                                newInit
                            ];
                        } else {
                            init.push(newInit);
                        }
                    }
                }
            }
        }
        if (kind === 0 || kind === 1) {
            if (init === void 0) {
                init = function(instance, init) {
                    return init;
                };
            } else if (typeof init !== "function") {
                var ownInitializers = init;
                init = function(instance, init) {
                    var value = init;
                    for(var i = 0; i < ownInitializers.length; i++){
                        value = ownInitializers[i].call(instance, value);
                    }
                    return value;
                };
            } else {
                var originalInitializer = init;
                init = function(instance, init) {
                    return originalInitializer.call(instance, init);
                };
            }
            ret.push(init);
        }
        if (kind !== 0) {
            if (kind === 1) {
                desc.get = value.get;
                desc.set = value.set;
            } else if (kind === 2) {
                desc.value = value;
            } else if (kind === 3) {
                desc.get = value;
            } else if (kind === 4) {
                desc.set = value;
            }
            if (isPrivate) {
                if (kind === 1) {
                    ret.push(function(instance, args) {
                        return value.get.call(instance, args);
                    });
                    ret.push(function(instance, args) {
                        return value.set.call(instance, args);
                    });
                } else if (kind === 2) {
                    ret.push(value);
                } else {
                    ret.push(function(instance, args) {
                        return value.call(instance, args);
                    });
                }
            } else {
                Object.defineProperty(base, name, desc);
            }
        }
    }
    function applyMemberDecs(Class, decInfos, metadata) {
        var ret = [];
        var protoInitializers;
        var staticInitializers;
        var existingProtoNonFields = new Map();
        var existingStaticNonFields = new Map();
        for(var i = 0; i < decInfos.length; i++){
            var decInfo = decInfos[i];
            if (!Array.isArray(decInfo)) continue;
            var kind = decInfo[1];
            var name = decInfo[2];
            var isPrivate = decInfo.length > 3;
            var isStatic = kind >= 5;
            var base;
            var initializers;
            if (isStatic) {
                base = Class;
                kind = kind - 5;
                staticInitializers = staticInitializers || [];
                initializers = staticInitializers;
            } else {
                base = Class.prototype;
                protoInitializers = protoInitializers || [];
                initializers = protoInitializers;
            }
            if (kind !== 0 && !isPrivate) {
                var existingNonFields = isStatic ? existingStaticNonFields : existingProtoNonFields;
                var existingKind = existingNonFields.get(name) || 0;
                if (existingKind === true || existingKind === 3 && kind !== 4 || existingKind === 4 && kind !== 3) {
                    throw new Error("Attempted to decorate a public method/accessor that has the same name as a previously decorated public method/accessor. This is not currently supported by the decorators plugin. Property name was: " + name);
                } else if (!existingKind && kind > 2) {
                    existingNonFields.set(name, kind);
                } else {
                    existingNonFields.set(name, true);
                }
            }
            applyMemberDec(ret, base, decInfo, name, kind, isStatic, isPrivate, initializers, metadata);
        }
        pushInitializers(ret, protoInitializers);
        pushInitializers(ret, staticInitializers);
        return ret;
    }
    function pushInitializers(ret, initializers) {
        if (initializers) {
            ret.push(function(instance) {
                for(var i = 0; i < initializers.length; i++){
                    initializers[i].call(instance);
                }
                return instance;
            });
        }
    }
    function applyClassDecs(targetClass, classDecs, metadata) {
        if (classDecs.length > 0) {
            var initializers = [];
            var newClass = targetClass;
            var name = targetClass.name;
            for(var i = classDecs.length - 1; i >= 0; i--){
                var decoratorFinishedRef = {
                    v: false
                };
                try {
                    var nextNewClass = classDecs[i](newClass, {
                        kind: "class",
                        name: name,
                        addInitializer: createAddInitializerMethod(initializers, decoratorFinishedRef),
                        metadata
                    });
                } finally{
                    decoratorFinishedRef.v = true;
                }
                if (nextNewClass !== undefined) {
                    assertValidReturnValue(10, nextNewClass);
                    newClass = nextNewClass;
                }
            }
            return [
                defineMetadata(newClass, metadata),
                function() {
                    for(var i = 0; i < initializers.length; i++){
                        initializers[i].call(newClass);
                    }
                }
            ];
        }
    }
    function defineMetadata(Class, metadata) {
        return Object.defineProperty(Class, Symbol.metadata || Symbol.for("Symbol.metadata"), {
            configurable: true,
            enumerable: true,
            value: metadata
        });
    }
    return function applyDecs2203R(targetClass, memberDecs, classDecs, parentClass) {
        if (parentClass !== void 0) {
            var parentMetadata = parentClass[Symbol.metadata || Symbol.for("Symbol.metadata")];
        }
        var metadata = Object.create(parentMetadata === void 0 ? null : parentMetadata);
        var e = applyMemberDecs(targetClass, memberDecs, metadata);
        if (!classDecs.length) defineMetadata(targetClass, metadata);
        return {
            e: e,
            get c () {
                return applyClassDecs(targetClass, classDecs, metadata);
            }
        };
    };
}
function _apply_decs_2203_r$2(targetClass, memberDecs, classDecs, parentClass) {
    return (_apply_decs_2203_r$2 = applyDecs2203RFactory$2())(targetClass, memberDecs, classDecs, parentClass);
}
function _identity$2(x) {
    return x;
}
var _dec$2, _initClass$2, _ViElement$2, _dec1$2, _dec2$2, _dec3$2, _dec4$2, _dec5$2, _dec6$1, _dec7$1, _dec8$1, _dec9$1, _dec10$1, _dec11$1, _dec12, _dec13, _dec14, _dec15, _dec16, _dec17, _dec18, _dec19, _dec20, _dec21, _dec22, _init_layout, _init_size$1, _init_bordered$1, _init_split$1, _init_loading, _init_emptyText, _init_gridColumns, _init_maxHeight, /** Currently selected `<vi-list-item>` `id` (preserved across infinite/virtualized scrolling). */ _init_selectedId, /** Enables multi-selection mode (tracks `selectedIds`). */ _init_multiple, /** Selected item IDs when `multiple` is enabled. */ _init_selectedIds, /** Optional data array for template-driven rendering. */ _init_items, /** Template callback used to render each item when `items` is provided. */ _init_itemTemplate, /** Infinite scroll configuration object (offset, page, pageSize, direction, etc.). */ _init_infiniteScrollConfig, /** Enables DOM virtualization via `@lit-labs/virtualizer` for very large lists (e.g. 10k+ items). */ _init_virtualized, _init__bodyEl, _init__itemsEl, _init__hasHeader, _init__hasFooter, _init__hasLoadMore, _init__hasSlottedItems, _init__hasClickableItems, _initProto$2;
let _ViList;
_dec$2 = t('vi-list'), _dec1$2 = n({
    type: String,
    reflect: true
}), _dec2$2 = n({
    type: String,
    reflect: true
}), _dec3$2 = n({
    type: Boolean,
    reflect: true
}), _dec4$2 = n({
    type: Boolean,
    reflect: true
}), _dec5$2 = n({
    type: Boolean,
    reflect: true
}), _dec6$1 = n({
    type: String,
    attribute: 'empty-text'
}), _dec7$1 = n({
    type: Number,
    attribute: 'grid-columns'
}), _dec8$1 = n({
    type: String,
    attribute: 'max-height'
}), _dec9$1 = n({
    type: String,
    attribute: 'selected-id',
    reflect: true
}), _dec10$1 = n({
    type: Boolean,
    reflect: true
}), _dec11$1 = n({
    attribute: false
}), _dec12 = n({
    attribute: false
}), _dec13 = n({
    attribute: false
}), _dec14 = n({
    attribute: false
}), _dec15 = n({
    type: Boolean,
    reflect: true
}), _dec16 = e$1('.vi-list__body'), _dec17 = e$1('.vi-list__items'), _dec18 = r(), _dec19 = r(), _dec20 = r(), _dec21 = r(), _dec22 = r();
new class extends _identity$2 {
    constructor(){
        super(_ViList), _initClass$2();
    }
    static{
        class ViList extends (_ViElement$2 = ViElement) {
            static{
                ({ e: [_init_layout, _init_size$1, _init_bordered$1, _init_split$1, _init_loading, _init_emptyText, _init_gridColumns, _init_maxHeight, _init_selectedId, _init_multiple, _init_selectedIds, _init_items, _init_itemTemplate, _init_infiniteScrollConfig, _init_virtualized, _init__bodyEl, _init__itemsEl, _init__hasHeader, _init__hasFooter, _init__hasLoadMore, _init__hasSlottedItems, _init__hasClickableItems, _initProto$2], c: [_ViList, _initClass$2] } = _apply_decs_2203_r$2(this, [
                    [
                        _dec1$2,
                        1,
                        "layout"
                    ],
                    [
                        _dec2$2,
                        1,
                        "size"
                    ],
                    [
                        _dec3$2,
                        1,
                        "bordered"
                    ],
                    [
                        _dec4$2,
                        1,
                        "split"
                    ],
                    [
                        _dec5$2,
                        1,
                        "loading"
                    ],
                    [
                        _dec6$1,
                        1,
                        "emptyText"
                    ],
                    [
                        _dec7$1,
                        1,
                        "gridColumns"
                    ],
                    [
                        _dec8$1,
                        1,
                        "maxHeight"
                    ],
                    [
                        _dec9$1,
                        1,
                        "selectedId"
                    ],
                    [
                        _dec10$1,
                        1,
                        "multiple"
                    ],
                    [
                        _dec11$1,
                        1,
                        "selectedIds"
                    ],
                    [
                        _dec12,
                        1,
                        "items"
                    ],
                    [
                        _dec13,
                        1,
                        "itemTemplate"
                    ],
                    [
                        _dec14,
                        1,
                        "infiniteScrollConfig"
                    ],
                    [
                        _dec15,
                        1,
                        "virtualized"
                    ],
                    [
                        _dec16,
                        1,
                        "_bodyEl"
                    ],
                    [
                        _dec17,
                        1,
                        "_itemsEl"
                    ],
                    [
                        _dec18,
                        1,
                        "_hasHeader"
                    ],
                    [
                        _dec19,
                        1,
                        "_hasFooter"
                    ],
                    [
                        _dec20,
                        1,
                        "_hasLoadMore"
                    ],
                    [
                        _dec21,
                        1,
                        "_hasSlottedItems"
                    ],
                    [
                        _dec22,
                        1,
                        "_hasClickableItems"
                    ]
                ], [
                    _dec$2
                ], _ViElement$2));
            }
            static styles = i`
    ${r$1(listStyles)}
  `;
            #___private_layout_1 = (_initProto$2(this), _init_layout(this, 'vertical'));
            get layout() {
                return this.#___private_layout_1;
            }
            set layout(_v) {
                this.#___private_layout_1 = _v;
            }
            #___private_size_2 = _init_size$1(this, 'md');
            get size() {
                return this.#___private_size_2;
            }
            set size(_v) {
                this.#___private_size_2 = _v;
            }
            #___private_bordered_3 = _init_bordered$1(this, false);
            get bordered() {
                return this.#___private_bordered_3;
            }
            set bordered(_v) {
                this.#___private_bordered_3 = _v;
            }
            #___private_split_4 = _init_split$1(this, true);
            get split() {
                return this.#___private_split_4;
            }
            set split(_v) {
                this.#___private_split_4 = _v;
            }
            #___private_loading_5 = _init_loading(this, false);
            get loading() {
                return this.#___private_loading_5;
            }
            set loading(_v) {
                this.#___private_loading_5 = _v;
            }
            #___private_emptyText_6 = _init_emptyText(this, 'No items to display');
            get emptyText() {
                return this.#___private_emptyText_6;
            }
            set emptyText(_v) {
                this.#___private_emptyText_6 = _v;
            }
            #___private_gridColumns_7 = _init_gridColumns(this, 3);
            get gridColumns() {
                return this.#___private_gridColumns_7;
            }
            set gridColumns(_v) {
                this.#___private_gridColumns_7 = _v;
            }
            #___private_maxHeight_8 = _init_maxHeight(this, '');
            get maxHeight() {
                return this.#___private_maxHeight_8;
            }
            set maxHeight(_v) {
                this.#___private_maxHeight_8 = _v;
            }
            #___private_selectedId_9 = _init_selectedId(this, '');
            get selectedId() {
                return this.#___private_selectedId_9;
            }
            set selectedId(_v) {
                this.#___private_selectedId_9 = _v;
            }
            #___private_multiple_10 = _init_multiple(this, false);
            get multiple() {
                return this.#___private_multiple_10;
            }
            set multiple(_v) {
                this.#___private_multiple_10 = _v;
            }
            #___private_selectedIds_11 = _init_selectedIds(this, []);
            get selectedIds() {
                return this.#___private_selectedIds_11;
            }
            set selectedIds(_v) {
                this.#___private_selectedIds_11 = _v;
            }
            #___private_items_12 = _init_items(this);
            get items() {
                return this.#___private_items_12;
            }
            set items(_v) {
                this.#___private_items_12 = _v;
            }
            #___private_itemTemplate_13 = _init_itemTemplate(this);
            get itemTemplate() {
                return this.#___private_itemTemplate_13;
            }
            set itemTemplate(_v) {
                this.#___private_itemTemplate_13 = _v;
            }
            #___private_infiniteScrollConfig_14 = _init_infiniteScrollConfig(this);
            get infiniteScrollConfig() {
                return this.#___private_infiniteScrollConfig_14;
            }
            set infiniteScrollConfig(_v) {
                this.#___private_infiniteScrollConfig_14 = _v;
            }
            #___private_virtualized_15 = _init_virtualized(this, false);
            get virtualized() {
                return this.#___private_virtualized_15;
            }
            set virtualized(_v) {
                this.#___private_virtualized_15 = _v;
            }
            #___private__bodyEl_16 = _init__bodyEl(this, null);
            get _bodyEl() {
                return this.#___private__bodyEl_16;
            }
            set _bodyEl(_v) {
                this.#___private__bodyEl_16 = _v;
            }
            #___private__itemsEl_17 = _init__itemsEl(this, null);
            get _itemsEl() {
                return this.#___private__itemsEl_17;
            }
            set _itemsEl(_v) {
                this.#___private__itemsEl_17 = _v;
            }
            #___private__hasHeader_18 = _init__hasHeader(this, false);
            get _hasHeader() {
                return this.#___private__hasHeader_18;
            }
            set _hasHeader(_v) {
                this.#___private__hasHeader_18 = _v;
            }
            #___private__hasFooter_19 = _init__hasFooter(this, false);
            get _hasFooter() {
                return this.#___private__hasFooter_19;
            }
            set _hasFooter(_v) {
                this.#___private__hasFooter_19 = _v;
            }
            #___private__hasLoadMore_20 = _init__hasLoadMore(this, false);
            get _hasLoadMore() {
                return this.#___private__hasLoadMore_20;
            }
            set _hasLoadMore(_v) {
                this.#___private__hasLoadMore_20 = _v;
            }
            #___private__hasSlottedItems_21 = _init__hasSlottedItems(this, false);
            get _hasSlottedItems() {
                return this.#___private__hasSlottedItems_21;
            }
            set _hasSlottedItems(_v) {
                this.#___private__hasSlottedItems_21 = _v;
            }
            #___private__hasClickableItems_22 = _init__hasClickableItems(this, false);
            get _hasClickableItems() {
                return this.#___private__hasClickableItems_22;
            }
            set _hasClickableItems(_v) {
                this.#___private__hasClickableItems_22 = _v;
            }
            _lastScrollTop = 0;
            _lastEmitTimestamp = 0;
            _activeItemId = '';
            get _scrollConfig() {
                return {
                    ...DEFAULT_INFINITE_SCROLL_CONFIG,
                    ...this.infiniteScrollConfig
                };
            }
            _handleHeaderSlotChange(e) {
                const slot = e.target;
                this._hasHeader = slot.assignedNodes({
                    flatten: true
                }).length > 0;
            }
            _handleFooterSlotChange(e) {
                const slot = e.target;
                this._hasFooter = slot.assignedNodes({
                    flatten: true
                }).length > 0;
            }
            _handleLoadMoreSlotChange(e) {
                const slot = e.target;
                this._hasLoadMore = slot.assignedNodes({
                    flatten: true
                }).length > 0;
            }
            _handleDefaultSlotChange(e) {
                const slot = e.target;
                const assigned = slot.assignedElements({
                    flatten: true
                });
                this._hasSlottedItems = assigned.length > 0;
                this._syncSlottedItems(assigned);
            }
            get _isSelectionActive() {
                return this._hasClickableItems || this.multiple || Boolean(this.selectedId) || this.selectedIds.length > 0;
            }
            _isItemSelected(id) {
                if (!id) return false;
                return this.multiple ? this.selectedIds.includes(id) : id === this.selectedId;
            }
            _syncRovingTabIndex(elements) {
                const focusable = elements.filter((el)=>el.clickable && !el.disabled);
                if (!focusable.length) return;
                if (!this._isSelectionActive) {
                    for (const el of focusable){
                        el.tabStop = undefined;
                    }
                    return;
                }
                const activeId = focusable.some((el)=>el.id === this._activeItemId) ? this._activeItemId : focusable.some((el)=>el.id === this.selectedId) ? this.selectedId : focusable[0].id;
                this._activeItemId = activeId;
                for (const el of focusable){
                    const isActive = el.id === activeId;
                    el.tabStop = isActive ? 0 : -1;
                    const actions = el.querySelectorAll('[slot="actions"]');
                    for (const action of actions){
                        if (!action.hasAttribute('disabled')) {
                            action.tabIndex = isActive ? 0 : -1;
                        }
                    }
                }
            }
            _syncSlottedItems(elements) {
                const selectionActive = this._isSelectionActive;
                const listItems = [];
                for (const el of elements){
                    if (el.tagName === 'VI-LIST-ITEM') {
                        const item = el;
                        if (this.layout === 'grid') {
                            item.split = false;
                            item.bordered = true;
                        } else {
                            item.split = this.split;
                            item.bordered = false;
                        }
                        item.size = this.size;
                        item.selectable = selectionActive;
                        item.selected = this._isItemSelected(item.id);
                        listItems.push(item);
                    }
                }
                const hasClickable = listItems.some((item)=>Boolean(item.clickable));
                if (hasClickable !== this._hasClickableItems) {
                    this._hasClickableItems = hasClickable;
                }
                this._syncRovingTabIndex(listItems);
            }
            _syncShadowItems() {
                if (!this.shadowRoot) return;
                const selectionActive = this._isSelectionActive;
                const shadowItems = Array.from(this.shadowRoot.querySelectorAll('vi-list-item'));
                const hasClickable = shadowItems.some((item)=>Boolean(item.clickable));
                if (hasClickable !== this._hasClickableItems) {
                    this._hasClickableItems = hasClickable;
                }
                for (const item of shadowItems){
                    if (this.layout === 'grid') {
                        item.split = false;
                        item.bordered = true;
                    } else {
                        item.split = this.split;
                        item.bordered = false;
                    }
                    item.size = this.size;
                    item.selectable = selectionActive || hasClickable;
                    item.selected = this._isItemSelected(item.id);
                }
                this._syncRovingTabIndex(shadowItems);
            }
            _handleRangeChanged = ()=>{
                queueMicrotask(()=>this._syncShadowItems());
            };
            _handleActionsChange = ()=>{
                this._syncRovingTabIndex(this._getFocusableItems());
            };
            connectedCallback() {
                super.connectedCallback();
                this.addEventListener('vi-list-item-actions-change', this._handleActionsChange);
            }
            disconnectedCallback() {
                super.disconnectedCallback();
                this.removeEventListener('vi-list-item-actions-change', this._handleActionsChange);
            }
            updated(changed) {
                super.updated(changed);
                if (changed.has('split') || changed.has('layout') || changed.has('size') || changed.has('selectedId') || changed.has('selectedIds') || changed.has('multiple') || changed.has('items')) {
                    const slot = this.shadowRoot?.querySelector('slot:not([name])');
                    if (slot) {
                        this._syncSlottedItems(slot.assignedElements({
                            flatten: true
                        }));
                    }
                    this._syncShadowItems();
                }
            }
            _handleItemClick = (e)=>{
                const detail = e.detail;
                const id = detail?.id;
                if (!id) return;
                let isSelected;
                let nextSelectedIds;
                if (this.multiple) {
                    const exists = this.selectedIds.includes(id);
                    isSelected = !exists;
                    nextSelectedIds = exists ? this.selectedIds.filter((entry)=>entry !== id) : [
                        ...this.selectedIds,
                        id
                    ];
                    this.selectedIds = nextSelectedIds;
                    this.selectedId = id;
                } else {
                    if (this.selectedId === id) {
                        return;
                    }
                    isSelected = true;
                    nextSelectedIds = [
                        id
                    ];
                    this.selectedId = id;
                    this.selectedIds = nextSelectedIds;
                }
                this.dispatchEvent(new CustomEvent('vi-list-selection-change', {
                    detail: {
                        selectedIds: nextSelectedIds,
                        selectedId: id,
                        selected: isSelected,
                        data: detail?.data,
                        mode: this.multiple ? 'multiple' : 'single'
                    },
                    bubbles: true,
                    composed: true
                }));
            };
            _handleScroll = (e)=>{
                const cfg = this._scrollConfig;
                const el = this.scrollContainer;
                if (!cfg.enabled || !el || cfg.loading || !cfg.hasMore) return;
                if (e.currentTarget && e.currentTarget !== el) return;
                const { scrollTop, scrollHeight, clientHeight } = el;
                const direction = scrollTop >= this._lastScrollTop ? 'down' : 'up';
                this._lastScrollTop = scrollTop;
                const now = Date.now();
                if (now - this._lastEmitTimestamp < cfg.debounceMs) return;
                const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
                const distanceFromTop = scrollTop;
                const shouldEmitDown = (cfg.direction === 'down' || cfg.direction === 'both') && direction === 'down' && distanceFromBottom <= cfg.offset;
                const shouldEmitUp = (cfg.direction === 'up' || cfg.direction === 'both') && direction === 'up' && distanceFromTop <= cfg.offset;
                if (!shouldEmitDown && !shouldEmitUp) return;
                this._lastEmitTimestamp = now;
                this.dispatchEvent(new CustomEvent('vi-list-scroll', {
                    detail: {
                        direction,
                        page: cfg.page,
                        pageSize: cfg.pageSize
                    },
                    bubbles: true,
                    composed: true
                }));
            };
            _getFocusableItems() {
                const slotted = Array.from(this.querySelectorAll('vi-list-item[clickable]:not([disabled])'));
                if (slotted.length > 0) return slotted;
                return Array.from(this.shadowRoot?.querySelectorAll('vi-list-item[clickable]:not([disabled])') ?? []);
            }
            _handleListKeyDown = (e)=>{
                if (e.defaultPrevented) return;
                if (![
                    'ArrowDown',
                    'ArrowUp',
                    'Home',
                    'End'
                ].includes(e.key)) return;
                if (e.composedPath().some((node)=>node instanceof HTMLElement && (node.getAttribute('slot') === 'actions' || node.getAttribute('role') === 'menu' || node.tagName === 'VI-MENU' || node.tagName === 'VI-KEBAB-MENU'))) {
                    return;
                }
                const items = this._getFocusableItems();
                if (!items.length) return;
                const currentItem = e.composedPath().find((node)=>node instanceof HTMLElement && node.tagName === 'VI-LIST-ITEM');
                let currentIndex = currentItem ? items.indexOf(currentItem) : -1;
                // Start from the currently selected visible row if none is focused, else first row
                if (currentIndex === -1 && this.selectedId) {
                    currentIndex = items.findIndex((item)=>item.id === this.selectedId);
                }
                e.preventDefault();
                if (this.virtualized && (e.key === 'Home' || e.key === 'End')) {
                    const scroller = this.scrollContainer;
                    if (scroller) {
                        scroller.scrollTop = e.key === 'Home' ? 0 : scroller.scrollHeight;
                        scroller.dispatchEvent(new Event('scroll'));
                    }
                    requestAnimationFrame(()=>{
                        const mounted = this._getFocusableItems();
                        if (!mounted.length) return;
                        const target = e.key === 'Home' ? mounted[0] : mounted[mounted.length - 1];
                        const inner = target?.shadowRoot?.querySelector('.vi-list-item');
                        (inner ?? target)?.focus();
                    });
                    return;
                }
                let targetIndex = 0;
                if (e.key === 'ArrowDown') {
                    if (this.virtualized && currentIndex === items.length - 1) {
                        const scroller = this.scrollContainer;
                        const rowHeight = currentItem?.getBoundingClientRect().height || 64;
                        if (scroller && scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight) {
                            scroller.scrollTop += rowHeight;
                            scroller.dispatchEvent(new Event('scroll'));
                            requestAnimationFrame(()=>{
                                const mounted = this._getFocusableItems();
                                const currentPos = currentItem ? mounted.indexOf(currentItem) : -1;
                                const next = currentPos >= 0 && currentPos < mounted.length - 1 ? mounted[currentPos + 1] : mounted[mounted.length - 1];
                                if (next) {
                                    this._activeItemId = next.id;
                                    this._syncRovingTabIndex(mounted);
                                    const inner = next.shadowRoot?.querySelector('.vi-list-item');
                                    (inner ?? next).focus();
                                }
                            });
                            return;
                        }
                    }
                    targetIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
                } else if (e.key === 'ArrowUp') {
                    if (this.virtualized && currentIndex === 0) {
                        const scroller = this.scrollContainer;
                        const rowHeight = currentItem?.getBoundingClientRect().height || 64;
                        if (scroller && scroller.scrollTop > 0) {
                            scroller.scrollTop = Math.max(0, scroller.scrollTop - rowHeight);
                            scroller.dispatchEvent(new Event('scroll'));
                            requestAnimationFrame(()=>{
                                const mounted = this._getFocusableItems();
                                const currentPos = currentItem ? mounted.indexOf(currentItem) : -1;
                                const prev = currentPos > 0 ? mounted[currentPos - 1] : mounted[0];
                                if (prev) {
                                    this._activeItemId = prev.id;
                                    this._syncRovingTabIndex(mounted);
                                    const inner = prev.shadowRoot?.querySelector('.vi-list-item');
                                    (inner ?? prev).focus();
                                }
                            });
                            return;
                        }
                    }
                    targetIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
                } else if (e.key === 'Home') {
                    targetIndex = 0;
                } else if (e.key === 'End') {
                    targetIndex = items.length - 1;
                }
                const target = items[targetIndex];
                if (target) {
                    this._activeItemId = target.id;
                    this._syncRovingTabIndex(items);
                }
                const inner = target?.shadowRoot?.querySelector('.vi-list-item');
                target?.scrollIntoView?.({
                    block: 'nearest'
                });
                (inner ?? target)?.focus();
            };
            /** Exposes scroll container for programmatic positioning (e.g. jump to top). */ get scrollContainer() {
                return this.virtualized && this._itemsEl ? this._itemsEl : this._bodyEl;
            }
            _renderBodyContent() {
                const isDataMode = Array.isArray(this.items);
                const hasItems = isDataMode ? this.items.length > 0 : this._hasSlottedItems;
                if (this.loading && !hasItems) {
                    return b`
        <div class="vi-list__skeleton-group" part="loading">
          <vi-skeleton></vi-skeleton>
          <vi-skeleton></vi-skeleton>
          <vi-skeleton></vi-skeleton>
        </div>
      `;
                }
                if (isDataMode && this.items.length > 0) {
                    const renderItem = (item, index)=>{
                        if (this.itemTemplate) {
                            return this.itemTemplate(item, index);
                        }
                        const itemId = item && typeof item === 'object' && 'id' in item ? String(item.id) : `vi-list-item-${index}`;
                        return b`
          <vi-list-item
            id=${itemId}
            .data=${item}
            size=${this.size}
            ?clickable=${this._isSelectionActive}
            ?split=${this.layout === 'vertical' && this.split}
            ?bordered=${this.layout === 'grid'}
          >
            ${String(item)}
          </vi-list-item>
        `;
                    };
                    return b`
        <div
          class="vi-list__items"
          role=${this._isSelectionActive ? 'listbox' : 'list'}
          aria-label=${this.ariaLabel || this.getAttribute('aria-label') || A}
          aria-labelledby=${this.getAttribute('aria-labelledby') || A}
          aria-multiselectable=${this._isSelectionActive && this.multiple ? 'true' : A}
          part="items"
          style=${this.virtualized ? o({
                        height: this.maxHeight || '100%',
                        overflowY: 'auto',
                        flex: '1 1 auto'
                    }) : A}
          @scroll=${this.virtualized ? this._handleScroll : A}
          @rangeChanged=${this.virtualized ? this._handleRangeChanged : A}
        >
          ${this.virtualized ? virtualize({
                        scroller: true,
                        items: this.items,
                        renderItem
                    }) : this.items.map((item, index)=>renderItem(item, index))}
        </div>
      `;
                }
                return b`
      <div
        class="vi-list__items"
        role=${this._isSelectionActive ? 'listbox' : 'list'}
        aria-label=${this.ariaLabel || this.getAttribute('aria-label') || A}
        aria-labelledby=${this.getAttribute('aria-labelledby') || A}
        aria-multiselectable=${this._isSelectionActive && this.multiple ? 'true' : A}
        part="items"
        ?hidden=${!hasItems}
      >
        <slot @slotchange=${this._handleDefaultSlotChange}></slot>
      </div>
      ${!hasItems && !this.loading ? b`
            <div class="vi-list__empty" part="empty">
              <slot name="empty">${this.emptyText}</slot>
            </div>
          ` : A}
    `;
            }
            render() {
                const cfg = this._scrollConfig;
                const classes = {
                    'vi-list': true,
                    'vi-list--bordered': this.bordered,
                    'vi-list--grid': this.layout === 'grid'
                };
                const bodyStyle = this.maxHeight ? {
                    maxHeight: this.maxHeight
                } : {};
                const hostStyle = this.layout === 'grid' ? {
                    '--vi-list-grid-columns': String(this.gridColumns)
                } : {};
                return b`
      <div class=${e(classes)} style=${o(hostStyle)} part="list">
        <div class="vi-list__header" part="header" ?hidden=${!this._hasHeader}>
          <slot
            name="header"
            @slotchange=${this._handleHeaderSlotChange}
          ></slot>
        </div>

        <div
          class="vi-list__body"
          part="body"
          style=${o(bodyStyle)}
          @scroll=${this._handleScroll}
          @keydown=${this._handleListKeyDown}
          @vi-list-item-click=${this._handleItemClick}
        >
          ${this._renderBodyContent()}
          ${cfg.enabled && cfg.loading ? b`
                <div class="vi-list__loading-inline" part="loading-more">
                  <vi-spin size="sm"></vi-spin>
                  <span>Loading more…</span>
                </div>
              ` : A}

          <div
            class="vi-list__load-more"
            part="load-more"
            ?hidden=${!this._hasLoadMore}
          >
            <slot
              name="load-more"
              @slotchange=${this._handleLoadMoreSlotChange}
            ></slot>
          </div>
        </div>

        <div class="vi-list__footer" part="footer" ?hidden=${!this._hasFooter}>
          <slot
            name="footer"
            @slotchange=${this._handleFooterSlotChange}
          ></slot>
        </div>
      </div>
    `;
            }
        }
    }
}();

const itemStyles = "@charset \"UTF-8\";@layer reset,components,utilities;:root[data-theme=light],[data-theme=light]{color-scheme:light}:root[data-theme=dark],[data-theme=dark]{color-scheme:dark}@layer utilities{.vi-scrollbar{scrollbar-width:thin;scrollbar-color:var(--vi-scrollbar-thumb, var(--vi-color-grey-400, #bdbdbd)) var(--vi-scrollbar-track, transparent)}.vi-scrollbar::-webkit-scrollbar{width:var(--vi-scrollbar-size, 8px);height:var(--vi-scrollbar-size, 8px)}.vi-scrollbar::-webkit-scrollbar-track{background:var(--vi-scrollbar-track, transparent)}.vi-scrollbar::-webkit-scrollbar-thumb{background-color:var(--vi-scrollbar-thumb, var(--vi-color-grey-400, #bdbdbd));border-radius:var(--vi-border-radius-full, var(--vi-border-radius-full, 9999px));border:2px solid transparent;background-clip:content-box}.vi-scrollbar::-webkit-scrollbar-thumb:hover{background-color:var(--vi-scrollbar-thumb-hover, var(--vi-color-grey-600, #757575))}}:root[data-theme=dark],:root[data-theme=dark] *,[data-theme=dark],[data-theme=dark] *{scrollbar-width:thin;scrollbar-color:var(--vi-scrollbar-thumb, var(--vi-border-03, #e0e0e0)) var(--vi-scrollbar-track, transparent)}@layer components{.vi-list{display:flex;flex-direction:column;box-sizing:border-box;width:100%;background-color:var(--vi-list-bg, var(--vi-layer-01, #ffffff));color:var(--vi-list-color, var(--vi-text-primary, #111827));font-family:var(--vi-list-font-family, var(--vi-font-family-base, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif));font-size:var(--vi-list-font-size, var(--vi-font-size-base, .875rem));line-height:var(--vi-line-height-normal, 1.5715);border-radius:var(--vi-list-border-radius, var(--vi-border-radius-lg, 8px));overflow:hidden}.vi-list--bordered{border:var(--vi-border-width-thin, 1px) solid var(--vi-list-border-color, var(--vi-border-02, #eeeeee))}.vi-list__header,.vi-list__footer{padding:var(--vi-list-header-padding, var(--vi-spacing-sm, .75rem) var(--vi-spacing-md, 1rem));background-color:var(--vi-list-header-bg, var(--vi-layer-02, #f3f4f6));color:var(--vi-list-header-color, var(--vi-text-primary, #111827));font-weight:var(--vi-font-weight-semibold, 600);font-size:var(--vi-font-size-sm, .8125rem);flex-shrink:0}.vi-list__header{border-bottom:var(--vi-border-width-thin, 1px) solid var(--vi-list-border-color, var(--vi-border-02, #eeeeee))}.vi-list__footer{border-top:var(--vi-border-width-thin, 1px) solid var(--vi-list-border-color, var(--vi-border-02, #eeeeee));font-weight:var(--vi-font-weight-normal, 400);color:var(--vi-text-secondary, #4b5563)}.vi-list__body{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:var(--vi-scrollbar-thumb, var(--vi-color-grey-400, #bdbdbd)) var(--vi-scrollbar-track, transparent)}.vi-list__body::-webkit-scrollbar{width:var(--vi-scrollbar-size, 8px);height:var(--vi-scrollbar-size, 8px)}.vi-list__body::-webkit-scrollbar-track{background:var(--vi-scrollbar-track, transparent)}.vi-list__body::-webkit-scrollbar-thumb{background-color:var(--vi-scrollbar-thumb, var(--vi-color-grey-400, #bdbdbd));border-radius:var(--vi-border-radius-full, var(--vi-border-radius-full, 9999px));border:2px solid transparent;background-clip:content-box}.vi-list__body::-webkit-scrollbar-thumb:hover{background-color:var(--vi-scrollbar-thumb-hover, var(--vi-color-grey-600, #757575))}.vi-list__items{display:flex;flex-direction:column;list-style:none;margin:0;padding:0}.vi-list--grid .vi-list__items{display:grid;grid-template-columns:repeat(var(--vi-list-grid-columns, 3),minmax(0,1fr));gap:var(--vi-list-grid-gap, var(--vi-spacing-md, 1rem));padding:var(--vi-list-grid-padding, var(--vi-spacing-md, 1rem))}.vi-list__loading,.vi-list__empty,.vi-list__load-more{display:flex;align-items:center;justify-content:center;padding:var(--vi-spacing-lg, 1.5rem) var(--vi-spacing-md, 1rem);color:var(--vi-text-secondary, #4b5563);font-size:var(--vi-font-size-sm, .8125rem)}.vi-list__loading-inline{display:flex;align-items:center;justify-content:center;gap:var(--vi-spacing-xs, .5rem);padding:var(--vi-spacing-sm, .75rem) var(--vi-spacing-md, 1rem);color:var(--vi-text-secondary, #4b5563);font-size:var(--vi-font-size-xs, .75rem);flex-shrink:0}.vi-list__skeleton-group{display:flex;flex-direction:column;gap:var(--vi-spacing-sm, .75rem);padding:var(--vi-spacing-md, 1rem)}.vi-list-item{display:flex;align-items:center;justify-content:space-between;gap:var(--vi-list-item-gap, var(--vi-spacing-md, 1rem));box-sizing:border-box;padding:var(--vi-list-item-padding, var(--vi-spacing-sm, .75rem) var(--vi-spacing-md, 1rem));background-color:var(--vi-list-item-bg, transparent);color:var(--vi-list-item-color, var(--vi-text-primary, #111827));transition:background-color .15s ease,border-color .15s ease}.vi-list-item--sm{padding:var(--vi-list-item-padding-sm, var(--vi-spacing-xs, .5rem) var(--vi-spacing-sm, .75rem))}.vi-list-item--lg{padding:var(--vi-list-item-padding-lg, var(--vi-spacing-md, 1rem) var(--vi-spacing-lg, 1.5rem))}.vi-list-item--clickable{cursor:pointer}.vi-list-item--clickable:hover:not(.vi-list-item--disabled){background-color:var(--vi-list-item-hover-bg, var(--vi-layer-hover-01, #f3f4f6))}.vi-list-item--clickable:focus-visible{outline:var(--vi-border-width-base, 2px) solid var(--vi-focus, var(--vi-focus, #3676d0));outline-offset:-2px}.vi-list-item--selected{background-color:var(--vi-list-item-selected-bg, var(--vi-bg-info, #e3f2fd))}.vi-list-item--selected.vi-list-item--clickable:hover:not(.vi-list-item--disabled){background-color:var(--vi-list-item-selected-bg, var(--vi-bg-info, #e3f2fd));filter:brightness(.96)}.vi-list-item--disabled{opacity:.45;cursor:not-allowed;pointer-events:none}.vi-list-item__content{display:flex;flex-direction:column;flex:1 1 auto;min-width:0}.vi-list-item__extra{display:flex;align-items:center;flex-shrink:0;color:var(--vi-text-secondary, #4b5563)}.vi-list-item__actions{display:flex;align-items:center;gap:var(--vi-spacing-xs, .5rem);flex-shrink:0}.vi-list-item-meta{display:flex;align-items:flex-start;gap:var(--vi-list-item-meta-gap, var(--vi-spacing-sm, .75rem));min-width:0;width:100%}.vi-list-item-meta__avatar{display:flex;align-items:center;justify-content:center;flex-shrink:0}.vi-list-item-meta__content{display:flex;flex-direction:column;gap:.125rem;flex:1 1 auto;min-width:0}.vi-list-item-meta__title{font-size:var(--vi-list-item-meta-title-size, var(--vi-font-size-base, .875rem));font-weight:var(--vi-font-weight-medium, 500);color:var(--vi-list-item-meta-title-color, var(--vi-text-primary, #111827));line-height:var(--vi-line-height-tight, 1.2)}.vi-list-item-meta__description{font-size:var(--vi-list-item-meta-description-size, var(--vi-font-size-sm, .8125rem));color:var(--vi-list-item-meta-description-color, var(--vi-text-secondary, #4b5563));line-height:var(--vi-line-height-normal, 1.5715)}@media(prefers-reduced-motion:reduce){.vi-list-item{transition:none}}}:host{display:block;width:100%;box-sizing:border-box}:host([split]){border-bottom:var(--vi-border-width-thin, 1px) solid var(--vi-list-border-color, var(--vi-border-02, #eeeeee))}:host([split]:last-of-type){border-bottom:none}:host([bordered]) .vi-list-item{border:var(--vi-border-width-thin, 1px) solid var(--vi-list-border-color, var(--vi-border-02, #eeeeee));border-radius:var(--vi-list-item-border-radius, var(--vi-border-radius-md, 6px));height:100%}[hidden]{display:none!important}";

function applyDecs2203RFactory$1() {
    function createAddInitializerMethod(initializers, decoratorFinishedRef) {
        return function addInitializer(initializer) {
            assertNotFinished(decoratorFinishedRef, "addInitializer");
            assertCallable(initializer, "An initializer");
            initializers.push(initializer);
        };
    }
    function memberDec(dec, name, desc, initializers, kind, isStatic, isPrivate, metadata, value) {
        var kindStr;
        switch(kind){
            case 1:
                kindStr = "accessor";
                break;
            case 2:
                kindStr = "method";
                break;
            case 3:
                kindStr = "getter";
                break;
            case 4:
                kindStr = "setter";
                break;
            default:
                kindStr = "field";
        }
        var ctx = {
            kind: kindStr,
            name: isPrivate ? "#" + name : name,
            static: isStatic,
            private: isPrivate,
            metadata: metadata
        };
        var decoratorFinishedRef = {
            v: false
        };
        ctx.addInitializer = createAddInitializerMethod(initializers, decoratorFinishedRef);
        var get, set;
        if (kind === 0) {
            if (isPrivate) {
                get = desc.get;
                set = desc.set;
            } else {
                get = function() {
                    return this[name];
                };
                set = function(v) {
                    this[name] = v;
                };
            }
        } else if (kind === 2) {
            get = function() {
                return desc.value;
            };
        } else {
            if (kind === 1 || kind === 3) {
                get = function() {
                    return desc.get.call(this);
                };
            }
            if (kind === 1 || kind === 4) {
                set = function(v) {
                    desc.set.call(this, v);
                };
            }
        }
        ctx.access = get && set ? {
            get: get,
            set: set
        } : get ? {
            get: get
        } : {
            set: set
        };
        try {
            return dec(value, ctx);
        } finally{
            decoratorFinishedRef.v = true;
        }
    }
    function assertNotFinished(decoratorFinishedRef, fnName) {
        if (decoratorFinishedRef.v) {
            throw new Error("attempted to call " + fnName + " after decoration was finished");
        }
    }
    function assertCallable(fn, hint) {
        if (typeof fn !== "function") {
            throw new TypeError(hint + " must be a function");
        }
    }
    function assertValidReturnValue(kind, value) {
        var type = typeof value;
        if (kind === 1) {
            if (type !== "object" || value === null) {
                throw new TypeError("accessor decorators must return an object with get, set, or init properties or void 0");
            }
            if (value.get !== undefined) {
                assertCallable(value.get, "accessor.get");
            }
            if (value.set !== undefined) {
                assertCallable(value.set, "accessor.set");
            }
            if (value.init !== undefined) {
                assertCallable(value.init, "accessor.init");
            }
        } else if (type !== "function") {
            var hint;
            if (kind === 0) {
                hint = "field";
            } else if (kind === 10) {
                hint = "class";
            } else {
                hint = "method";
            }
            throw new TypeError(hint + " decorators must return a function or void 0");
        }
    }
    function applyMemberDec(ret, base, decInfo, name, kind, isStatic, isPrivate, initializers, metadata) {
        var decs = decInfo[0];
        var desc, init, value;
        if (isPrivate) {
            if (kind === 0 || kind === 1) {
                desc = {
                    get: decInfo[3],
                    set: decInfo[4]
                };
            } else if (kind === 3) {
                desc = {
                    get: decInfo[3]
                };
            } else if (kind === 4) {
                desc = {
                    set: decInfo[3]
                };
            } else {
                desc = {
                    value: decInfo[3]
                };
            }
        } else if (kind !== 0) {
            desc = Object.getOwnPropertyDescriptor(base, name);
        }
        if (kind === 1) {
            value = {
                get: desc.get,
                set: desc.set
            };
        } else if (kind === 2) {
            value = desc.value;
        } else if (kind === 3) {
            value = desc.get;
        } else if (kind === 4) {
            value = desc.set;
        }
        var newValue, get, set;
        if (typeof decs === "function") {
            newValue = memberDec(decs, name, desc, initializers, kind, isStatic, isPrivate, metadata, value);
            if (newValue !== void 0) {
                assertValidReturnValue(kind, newValue);
                if (kind === 0) {
                    init = newValue;
                } else if (kind === 1) {
                    init = newValue.init;
                    get = newValue.get || value.get;
                    set = newValue.set || value.set;
                    value = {
                        get: get,
                        set: set
                    };
                } else {
                    value = newValue;
                }
            }
        } else {
            for(var i = decs.length - 1; i >= 0; i--){
                var dec = decs[i];
                newValue = memberDec(dec, name, desc, initializers, kind, isStatic, isPrivate, metadata, value);
                if (newValue !== void 0) {
                    assertValidReturnValue(kind, newValue);
                    var newInit;
                    if (kind === 0) {
                        newInit = newValue;
                    } else if (kind === 1) {
                        newInit = newValue.init;
                        get = newValue.get || value.get;
                        set = newValue.set || value.set;
                        value = {
                            get: get,
                            set: set
                        };
                    } else {
                        value = newValue;
                    }
                    if (newInit !== void 0) {
                        if (init === void 0) {
                            init = newInit;
                        } else if (typeof init === "function") {
                            init = [
                                init,
                                newInit
                            ];
                        } else {
                            init.push(newInit);
                        }
                    }
                }
            }
        }
        if (kind === 0 || kind === 1) {
            if (init === void 0) {
                init = function(instance, init) {
                    return init;
                };
            } else if (typeof init !== "function") {
                var ownInitializers = init;
                init = function(instance, init) {
                    var value = init;
                    for(var i = 0; i < ownInitializers.length; i++){
                        value = ownInitializers[i].call(instance, value);
                    }
                    return value;
                };
            } else {
                var originalInitializer = init;
                init = function(instance, init) {
                    return originalInitializer.call(instance, init);
                };
            }
            ret.push(init);
        }
        if (kind !== 0) {
            if (kind === 1) {
                desc.get = value.get;
                desc.set = value.set;
            } else if (kind === 2) {
                desc.value = value;
            } else if (kind === 3) {
                desc.get = value;
            } else if (kind === 4) {
                desc.set = value;
            }
            if (isPrivate) {
                if (kind === 1) {
                    ret.push(function(instance, args) {
                        return value.get.call(instance, args);
                    });
                    ret.push(function(instance, args) {
                        return value.set.call(instance, args);
                    });
                } else if (kind === 2) {
                    ret.push(value);
                } else {
                    ret.push(function(instance, args) {
                        return value.call(instance, args);
                    });
                }
            } else {
                Object.defineProperty(base, name, desc);
            }
        }
    }
    function applyMemberDecs(Class, decInfos, metadata) {
        var ret = [];
        var protoInitializers;
        var staticInitializers;
        var existingProtoNonFields = new Map();
        var existingStaticNonFields = new Map();
        for(var i = 0; i < decInfos.length; i++){
            var decInfo = decInfos[i];
            if (!Array.isArray(decInfo)) continue;
            var kind = decInfo[1];
            var name = decInfo[2];
            var isPrivate = decInfo.length > 3;
            var isStatic = kind >= 5;
            var base;
            var initializers;
            if (isStatic) {
                base = Class;
                kind = kind - 5;
                staticInitializers = staticInitializers || [];
                initializers = staticInitializers;
            } else {
                base = Class.prototype;
                protoInitializers = protoInitializers || [];
                initializers = protoInitializers;
            }
            if (kind !== 0 && !isPrivate) {
                var existingNonFields = isStatic ? existingStaticNonFields : existingProtoNonFields;
                var existingKind = existingNonFields.get(name) || 0;
                if (existingKind === true || existingKind === 3 && kind !== 4 || existingKind === 4 && kind !== 3) {
                    throw new Error("Attempted to decorate a public method/accessor that has the same name as a previously decorated public method/accessor. This is not currently supported by the decorators plugin. Property name was: " + name);
                } else if (!existingKind && kind > 2) {
                    existingNonFields.set(name, kind);
                } else {
                    existingNonFields.set(name, true);
                }
            }
            applyMemberDec(ret, base, decInfo, name, kind, isStatic, isPrivate, initializers, metadata);
        }
        pushInitializers(ret, protoInitializers);
        pushInitializers(ret, staticInitializers);
        return ret;
    }
    function pushInitializers(ret, initializers) {
        if (initializers) {
            ret.push(function(instance) {
                for(var i = 0; i < initializers.length; i++){
                    initializers[i].call(instance);
                }
                return instance;
            });
        }
    }
    function applyClassDecs(targetClass, classDecs, metadata) {
        if (classDecs.length > 0) {
            var initializers = [];
            var newClass = targetClass;
            var name = targetClass.name;
            for(var i = classDecs.length - 1; i >= 0; i--){
                var decoratorFinishedRef = {
                    v: false
                };
                try {
                    var nextNewClass = classDecs[i](newClass, {
                        kind: "class",
                        name: name,
                        addInitializer: createAddInitializerMethod(initializers, decoratorFinishedRef),
                        metadata
                    });
                } finally{
                    decoratorFinishedRef.v = true;
                }
                if (nextNewClass !== undefined) {
                    assertValidReturnValue(10, nextNewClass);
                    newClass = nextNewClass;
                }
            }
            return [
                defineMetadata(newClass, metadata),
                function() {
                    for(var i = 0; i < initializers.length; i++){
                        initializers[i].call(newClass);
                    }
                }
            ];
        }
    }
    function defineMetadata(Class, metadata) {
        return Object.defineProperty(Class, Symbol.metadata || Symbol.for("Symbol.metadata"), {
            configurable: true,
            enumerable: true,
            value: metadata
        });
    }
    return function applyDecs2203R(targetClass, memberDecs, classDecs, parentClass) {
        if (parentClass !== void 0) {
            var parentMetadata = parentClass[Symbol.metadata || Symbol.for("Symbol.metadata")];
        }
        var metadata = Object.create(parentMetadata === void 0 ? null : parentMetadata);
        var e = applyMemberDecs(targetClass, memberDecs, metadata);
        if (!classDecs.length) defineMetadata(targetClass, metadata);
        return {
            e: e,
            get c () {
                return applyClassDecs(targetClass, classDecs, metadata);
            }
        };
    };
}
function _apply_decs_2203_r$1(targetClass, memberDecs, classDecs, parentClass) {
    return (_apply_decs_2203_r$1 = applyDecs2203RFactory$1())(targetClass, memberDecs, classDecs, parentClass);
}
function _identity$1(x) {
    return x;
}
var _dec$1, _initClass$1, _ViElement$1, _dec1$1, _dec2$1, _dec3$1, _dec4$1, _dec5$1, _dec6, _dec7, _dec8, _dec9, _dec10, _dec11, _init_size, _init_clickable, _init_selected, _init_selectable, _init_disabled, _init_split, _init_bordered, /** Controlled tab stop for roving tabindex inside a `<vi-list>` listbox. */ _init_tabStop, /** Record object / arbitrary metadata emitted in `vi-list-item-click` detail. */ _init_data, _init__hasExtra, _init__hasActions, _initProto$1;
let _ViListItem;
_dec$1 = t('vi-list-item'), _dec1$1 = n({
    type: String,
    reflect: true
}), _dec2$1 = n({
    type: Boolean,
    reflect: true
}), _dec3$1 = n({
    type: Boolean,
    reflect: true
}), _dec4$1 = n({
    type: Boolean,
    reflect: true
}), _dec5$1 = n({
    type: Boolean,
    reflect: true
}), _dec6 = n({
    type: Boolean,
    reflect: true
}), _dec7 = n({
    type: Boolean,
    reflect: true
}), _dec8 = n({
    attribute: false
}), _dec9 = n({
    attribute: false
}), _dec10 = r(), _dec11 = r();
new class extends _identity$1 {
    constructor(){
        super(_ViListItem), _initClass$1();
    }
    static{
        class ViListItem extends (_ViElement$1 = ViElement) {
            static{
                ({ e: [_init_size, _init_clickable, _init_selected, _init_selectable, _init_disabled, _init_split, _init_bordered, _init_tabStop, _init_data, _init__hasExtra, _init__hasActions, _initProto$1], c: [_ViListItem, _initClass$1] } = _apply_decs_2203_r$1(this, [
                    [
                        _dec1$1,
                        1,
                        "size"
                    ],
                    [
                        _dec2$1,
                        1,
                        "clickable"
                    ],
                    [
                        _dec3$1,
                        1,
                        "selected"
                    ],
                    [
                        _dec4$1,
                        1,
                        "selectable"
                    ],
                    [
                        _dec5$1,
                        1,
                        "disabled"
                    ],
                    [
                        _dec6,
                        1,
                        "split"
                    ],
                    [
                        _dec7,
                        1,
                        "bordered"
                    ],
                    [
                        _dec8,
                        1,
                        "tabStop"
                    ],
                    [
                        _dec9,
                        1,
                        "data"
                    ],
                    [
                        _dec10,
                        1,
                        "_hasExtra"
                    ],
                    [
                        _dec11,
                        1,
                        "_hasActions"
                    ]
                ], [
                    _dec$1
                ], _ViElement$1));
            }
            static styles = i`
    ${r$1(itemStyles)}
  `;
            #___private_size_1 = (_initProto$1(this), _init_size(this, 'md'));
            get size() {
                return this.#___private_size_1;
            }
            set size(_v) {
                this.#___private_size_1 = _v;
            }
            #___private_clickable_2 = _init_clickable(this, false);
            get clickable() {
                return this.#___private_clickable_2;
            }
            set clickable(_v) {
                this.#___private_clickable_2 = _v;
            }
            #___private_selected_3 = _init_selected(this, false);
            get selected() {
                return this.#___private_selected_3;
            }
            set selected(_v) {
                this.#___private_selected_3 = _v;
            }
            #___private_selectable_4 = _init_selectable(this, false);
            get selectable() {
                return this.#___private_selectable_4;
            }
            set selectable(_v) {
                this.#___private_selectable_4 = _v;
            }
            #___private_disabled_5 = _init_disabled(this, false);
            get disabled() {
                return this.#___private_disabled_5;
            }
            set disabled(_v) {
                this.#___private_disabled_5 = _v;
            }
            #___private_split_6 = _init_split(this, false);
            get split() {
                return this.#___private_split_6;
            }
            set split(_v) {
                this.#___private_split_6 = _v;
            }
            #___private_bordered_7 = _init_bordered(this, false);
            get bordered() {
                return this.#___private_bordered_7;
            }
            set bordered(_v) {
                this.#___private_bordered_7 = _v;
            }
            #___private_tabStop_8 = _init_tabStop(this);
            get tabStop() {
                return this.#___private_tabStop_8;
            }
            set tabStop(_v) {
                this.#___private_tabStop_8 = _v;
            }
            #___private_data_9 = _init_data(this);
            get data() {
                return this.#___private_data_9;
            }
            set data(_v) {
                this.#___private_data_9 = _v;
            }
            #___private__hasExtra_10 = _init__hasExtra(this, false);
            get _hasExtra() {
                return this.#___private__hasExtra_10;
            }
            set _hasExtra(_v) {
                this.#___private__hasExtra_10 = _v;
            }
            #___private__hasActions_11 = _init__hasActions(this, false);
            get _hasActions() {
                return this.#___private__hasActions_11;
            }
            set _hasActions(_v) {
                this.#___private__hasActions_11 = _v;
            }
            static _nextId = 1;
            _hasCustomRole = false;
            connectedCallback() {
                super.connectedCallback();
                if (!this.hasAttribute('role')) {
                    this._syncAriaRole();
                } else {
                    const current = this.getAttribute('role');
                    this._hasCustomRole = current !== 'listitem' && current !== 'option';
                }
                if (!this.id) {
                    this.id = `vi-list-item-${ViListItem._nextId++}`;
                }
            }
            _syncAriaRole() {
                if (this._hasCustomRole) return;
                if (this.selectable || this.selected) {
                    this.setAttribute('role', 'option');
                    this.setAttribute('aria-selected', this.selected ? 'true' : 'false');
                } else {
                    this.setAttribute('role', 'listitem');
                    this.removeAttribute('aria-selected');
                }
            }
            updated(changed) {
                super.updated(changed);
                if (changed.has('selectable') || changed.has('selected')) {
                    this._syncAriaRole();
                }
            }
            _isFromActionsSlot(e) {
                return e.composedPath().some((node)=>node instanceof HTMLElement && node.getAttribute('slot') === 'actions');
            }
            _handleExtraSlotChange(e) {
                const slot = e.target;
                this._hasExtra = slot.assignedNodes({
                    flatten: true
                }).length > 0;
            }
            _handleActionsSlotChange(e) {
                const slot = e.target;
                this._hasActions = slot.assignedNodes({
                    flatten: true
                }).length > 0;
                this.dispatchEvent(new CustomEvent('vi-list-item-actions-change', {
                    bubbles: true,
                    composed: true
                }));
            }
            _emitClick() {
                if (this.disabled || !this.clickable) return;
                this.dispatchEvent(new CustomEvent('vi-list-item-click', {
                    detail: {
                        id: this.id,
                        selected: this.selected,
                        data: this.data,
                        element: this
                    },
                    bubbles: true,
                    composed: true
                }));
            }
            _handleClick(e) {
                if (!this.clickable || this.disabled) return;
                // Don't treat clicks inside the actions slot as item clicks
                if (this._isFromActionsSlot(e)) {
                    return;
                }
                this._emitClick();
            }
            _handleKeyDown(e) {
                if (!this.clickable || this.disabled) return;
                if (this._isFromActionsSlot(e)) {
                    return;
                }
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this._emitClick();
                }
            }
            render() {
                const classes = {
                    'vi-list-item': true,
                    [`vi-list-item--${this.size}`]: true,
                    'vi-list-item--clickable': this.clickable,
                    'vi-list-item--selected': this.selected,
                    'vi-list-item--disabled': this.disabled
                };
                return b`
      <div
        class=${e(classes)}
        part="item"
        tabindex=${this.clickable && !this.disabled ? String(this.tabStop ?? 0) : A}
        aria-disabled=${this.disabled ? 'true' : A}
        @click=${this._handleClick}
        @keydown=${this._handleKeyDown}
      >
        <div class="vi-list-item__content" part="content">
          <slot></slot>
        </div>
        <div
          class="vi-list-item__extra"
          part="extra"
          ?hidden=${!this._hasExtra}
        >
          <slot name="extra" @slotchange=${this._handleExtraSlotChange}></slot>
        </div>
        <div
          class="vi-list-item__actions"
          part="actions"
          ?hidden=${!this._hasActions}
        >
          <slot
            name="actions"
            @slotchange=${this._handleActionsSlotChange}
          ></slot>
        </div>
      </div>
    `;
            }
        }
    }
}();

const metaStyles = "@charset \"UTF-8\";@layer reset,components,utilities;:root[data-theme=light],[data-theme=light]{color-scheme:light}:root[data-theme=dark],[data-theme=dark]{color-scheme:dark}@layer utilities{.vi-scrollbar{scrollbar-width:thin;scrollbar-color:var(--vi-scrollbar-thumb, var(--vi-color-grey-400, #bdbdbd)) var(--vi-scrollbar-track, transparent)}.vi-scrollbar::-webkit-scrollbar{width:var(--vi-scrollbar-size, 8px);height:var(--vi-scrollbar-size, 8px)}.vi-scrollbar::-webkit-scrollbar-track{background:var(--vi-scrollbar-track, transparent)}.vi-scrollbar::-webkit-scrollbar-thumb{background-color:var(--vi-scrollbar-thumb, var(--vi-color-grey-400, #bdbdbd));border-radius:var(--vi-border-radius-full, var(--vi-border-radius-full, 9999px));border:2px solid transparent;background-clip:content-box}.vi-scrollbar::-webkit-scrollbar-thumb:hover{background-color:var(--vi-scrollbar-thumb-hover, var(--vi-color-grey-600, #757575))}}:root[data-theme=dark],:root[data-theme=dark] *,[data-theme=dark],[data-theme=dark] *{scrollbar-width:thin;scrollbar-color:var(--vi-scrollbar-thumb, var(--vi-border-03, #e0e0e0)) var(--vi-scrollbar-track, transparent)}@layer components{.vi-list{display:flex;flex-direction:column;box-sizing:border-box;width:100%;background-color:var(--vi-list-bg, var(--vi-layer-01, #ffffff));color:var(--vi-list-color, var(--vi-text-primary, #111827));font-family:var(--vi-list-font-family, var(--vi-font-family-base, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif));font-size:var(--vi-list-font-size, var(--vi-font-size-base, .875rem));line-height:var(--vi-line-height-normal, 1.5715);border-radius:var(--vi-list-border-radius, var(--vi-border-radius-lg, 8px));overflow:hidden}.vi-list--bordered{border:var(--vi-border-width-thin, 1px) solid var(--vi-list-border-color, var(--vi-border-02, #eeeeee))}.vi-list__header,.vi-list__footer{padding:var(--vi-list-header-padding, var(--vi-spacing-sm, .75rem) var(--vi-spacing-md, 1rem));background-color:var(--vi-list-header-bg, var(--vi-layer-02, #f3f4f6));color:var(--vi-list-header-color, var(--vi-text-primary, #111827));font-weight:var(--vi-font-weight-semibold, 600);font-size:var(--vi-font-size-sm, .8125rem);flex-shrink:0}.vi-list__header{border-bottom:var(--vi-border-width-thin, 1px) solid var(--vi-list-border-color, var(--vi-border-02, #eeeeee))}.vi-list__footer{border-top:var(--vi-border-width-thin, 1px) solid var(--vi-list-border-color, var(--vi-border-02, #eeeeee));font-weight:var(--vi-font-weight-normal, 400);color:var(--vi-text-secondary, #4b5563)}.vi-list__body{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:var(--vi-scrollbar-thumb, var(--vi-color-grey-400, #bdbdbd)) var(--vi-scrollbar-track, transparent)}.vi-list__body::-webkit-scrollbar{width:var(--vi-scrollbar-size, 8px);height:var(--vi-scrollbar-size, 8px)}.vi-list__body::-webkit-scrollbar-track{background:var(--vi-scrollbar-track, transparent)}.vi-list__body::-webkit-scrollbar-thumb{background-color:var(--vi-scrollbar-thumb, var(--vi-color-grey-400, #bdbdbd));border-radius:var(--vi-border-radius-full, var(--vi-border-radius-full, 9999px));border:2px solid transparent;background-clip:content-box}.vi-list__body::-webkit-scrollbar-thumb:hover{background-color:var(--vi-scrollbar-thumb-hover, var(--vi-color-grey-600, #757575))}.vi-list__items{display:flex;flex-direction:column;list-style:none;margin:0;padding:0}.vi-list--grid .vi-list__items{display:grid;grid-template-columns:repeat(var(--vi-list-grid-columns, 3),minmax(0,1fr));gap:var(--vi-list-grid-gap, var(--vi-spacing-md, 1rem));padding:var(--vi-list-grid-padding, var(--vi-spacing-md, 1rem))}.vi-list__loading,.vi-list__empty,.vi-list__load-more{display:flex;align-items:center;justify-content:center;padding:var(--vi-spacing-lg, 1.5rem) var(--vi-spacing-md, 1rem);color:var(--vi-text-secondary, #4b5563);font-size:var(--vi-font-size-sm, .8125rem)}.vi-list__loading-inline{display:flex;align-items:center;justify-content:center;gap:var(--vi-spacing-xs, .5rem);padding:var(--vi-spacing-sm, .75rem) var(--vi-spacing-md, 1rem);color:var(--vi-text-secondary, #4b5563);font-size:var(--vi-font-size-xs, .75rem);flex-shrink:0}.vi-list__skeleton-group{display:flex;flex-direction:column;gap:var(--vi-spacing-sm, .75rem);padding:var(--vi-spacing-md, 1rem)}.vi-list-item{display:flex;align-items:center;justify-content:space-between;gap:var(--vi-list-item-gap, var(--vi-spacing-md, 1rem));box-sizing:border-box;padding:var(--vi-list-item-padding, var(--vi-spacing-sm, .75rem) var(--vi-spacing-md, 1rem));background-color:var(--vi-list-item-bg, transparent);color:var(--vi-list-item-color, var(--vi-text-primary, #111827));transition:background-color .15s ease,border-color .15s ease}.vi-list-item--sm{padding:var(--vi-list-item-padding-sm, var(--vi-spacing-xs, .5rem) var(--vi-spacing-sm, .75rem))}.vi-list-item--lg{padding:var(--vi-list-item-padding-lg, var(--vi-spacing-md, 1rem) var(--vi-spacing-lg, 1.5rem))}.vi-list-item--clickable{cursor:pointer}.vi-list-item--clickable:hover:not(.vi-list-item--disabled){background-color:var(--vi-list-item-hover-bg, var(--vi-layer-hover-01, #f3f4f6))}.vi-list-item--clickable:focus-visible{outline:var(--vi-border-width-base, 2px) solid var(--vi-focus, var(--vi-focus, #3676d0));outline-offset:-2px}.vi-list-item--selected{background-color:var(--vi-list-item-selected-bg, var(--vi-bg-info, #e3f2fd))}.vi-list-item--selected.vi-list-item--clickable:hover:not(.vi-list-item--disabled){background-color:var(--vi-list-item-selected-bg, var(--vi-bg-info, #e3f2fd));filter:brightness(.96)}.vi-list-item--disabled{opacity:.45;cursor:not-allowed;pointer-events:none}.vi-list-item__content{display:flex;flex-direction:column;flex:1 1 auto;min-width:0}.vi-list-item__extra{display:flex;align-items:center;flex-shrink:0;color:var(--vi-text-secondary, #4b5563)}.vi-list-item__actions{display:flex;align-items:center;gap:var(--vi-spacing-xs, .5rem);flex-shrink:0}.vi-list-item-meta{display:flex;align-items:flex-start;gap:var(--vi-list-item-meta-gap, var(--vi-spacing-sm, .75rem));min-width:0;width:100%}.vi-list-item-meta__avatar{display:flex;align-items:center;justify-content:center;flex-shrink:0}.vi-list-item-meta__content{display:flex;flex-direction:column;gap:.125rem;flex:1 1 auto;min-width:0}.vi-list-item-meta__title{font-size:var(--vi-list-item-meta-title-size, var(--vi-font-size-base, .875rem));font-weight:var(--vi-font-weight-medium, 500);color:var(--vi-list-item-meta-title-color, var(--vi-text-primary, #111827));line-height:var(--vi-line-height-tight, 1.2)}.vi-list-item-meta__description{font-size:var(--vi-list-item-meta-description-size, var(--vi-font-size-sm, .8125rem));color:var(--vi-list-item-meta-description-color, var(--vi-text-secondary, #4b5563));line-height:var(--vi-line-height-normal, 1.5715)}@media(prefers-reduced-motion:reduce){.vi-list-item{transition:none}}}:host{display:block;width:100%;min-width:0}[hidden]{display:none!important}";

function applyDecs2203RFactory() {
    function createAddInitializerMethod(initializers, decoratorFinishedRef) {
        return function addInitializer(initializer) {
            assertNotFinished(decoratorFinishedRef, "addInitializer");
            assertCallable(initializer, "An initializer");
            initializers.push(initializer);
        };
    }
    function memberDec(dec, name, desc, initializers, kind, isStatic, isPrivate, metadata, value) {
        var kindStr;
        switch(kind){
            case 1:
                kindStr = "accessor";
                break;
            case 2:
                kindStr = "method";
                break;
            case 3:
                kindStr = "getter";
                break;
            case 4:
                kindStr = "setter";
                break;
            default:
                kindStr = "field";
        }
        var ctx = {
            kind: kindStr,
            name: isPrivate ? "#" + name : name,
            static: isStatic,
            private: isPrivate,
            metadata: metadata
        };
        var decoratorFinishedRef = {
            v: false
        };
        ctx.addInitializer = createAddInitializerMethod(initializers, decoratorFinishedRef);
        var get, set;
        if (kind === 0) {
            if (isPrivate) {
                get = desc.get;
                set = desc.set;
            } else {
                get = function() {
                    return this[name];
                };
                set = function(v) {
                    this[name] = v;
                };
            }
        } else if (kind === 2) {
            get = function() {
                return desc.value;
            };
        } else {
            if (kind === 1 || kind === 3) {
                get = function() {
                    return desc.get.call(this);
                };
            }
            if (kind === 1 || kind === 4) {
                set = function(v) {
                    desc.set.call(this, v);
                };
            }
        }
        ctx.access = get && set ? {
            get: get,
            set: set
        } : get ? {
            get: get
        } : {
            set: set
        };
        try {
            return dec(value, ctx);
        } finally{
            decoratorFinishedRef.v = true;
        }
    }
    function assertNotFinished(decoratorFinishedRef, fnName) {
        if (decoratorFinishedRef.v) {
            throw new Error("attempted to call " + fnName + " after decoration was finished");
        }
    }
    function assertCallable(fn, hint) {
        if (typeof fn !== "function") {
            throw new TypeError(hint + " must be a function");
        }
    }
    function assertValidReturnValue(kind, value) {
        var type = typeof value;
        if (kind === 1) {
            if (type !== "object" || value === null) {
                throw new TypeError("accessor decorators must return an object with get, set, or init properties or void 0");
            }
            if (value.get !== undefined) {
                assertCallable(value.get, "accessor.get");
            }
            if (value.set !== undefined) {
                assertCallable(value.set, "accessor.set");
            }
            if (value.init !== undefined) {
                assertCallable(value.init, "accessor.init");
            }
        } else if (type !== "function") {
            var hint;
            if (kind === 0) {
                hint = "field";
            } else if (kind === 10) {
                hint = "class";
            } else {
                hint = "method";
            }
            throw new TypeError(hint + " decorators must return a function or void 0");
        }
    }
    function applyMemberDec(ret, base, decInfo, name, kind, isStatic, isPrivate, initializers, metadata) {
        var decs = decInfo[0];
        var desc, init, value;
        if (isPrivate) {
            if (kind === 0 || kind === 1) {
                desc = {
                    get: decInfo[3],
                    set: decInfo[4]
                };
            } else if (kind === 3) {
                desc = {
                    get: decInfo[3]
                };
            } else if (kind === 4) {
                desc = {
                    set: decInfo[3]
                };
            } else {
                desc = {
                    value: decInfo[3]
                };
            }
        } else if (kind !== 0) {
            desc = Object.getOwnPropertyDescriptor(base, name);
        }
        if (kind === 1) {
            value = {
                get: desc.get,
                set: desc.set
            };
        } else if (kind === 2) {
            value = desc.value;
        } else if (kind === 3) {
            value = desc.get;
        } else if (kind === 4) {
            value = desc.set;
        }
        var newValue, get, set;
        if (typeof decs === "function") {
            newValue = memberDec(decs, name, desc, initializers, kind, isStatic, isPrivate, metadata, value);
            if (newValue !== void 0) {
                assertValidReturnValue(kind, newValue);
                if (kind === 0) {
                    init = newValue;
                } else if (kind === 1) {
                    init = newValue.init;
                    get = newValue.get || value.get;
                    set = newValue.set || value.set;
                    value = {
                        get: get,
                        set: set
                    };
                } else {
                    value = newValue;
                }
            }
        } else {
            for(var i = decs.length - 1; i >= 0; i--){
                var dec = decs[i];
                newValue = memberDec(dec, name, desc, initializers, kind, isStatic, isPrivate, metadata, value);
                if (newValue !== void 0) {
                    assertValidReturnValue(kind, newValue);
                    var newInit;
                    if (kind === 0) {
                        newInit = newValue;
                    } else if (kind === 1) {
                        newInit = newValue.init;
                        get = newValue.get || value.get;
                        set = newValue.set || value.set;
                        value = {
                            get: get,
                            set: set
                        };
                    } else {
                        value = newValue;
                    }
                    if (newInit !== void 0) {
                        if (init === void 0) {
                            init = newInit;
                        } else if (typeof init === "function") {
                            init = [
                                init,
                                newInit
                            ];
                        } else {
                            init.push(newInit);
                        }
                    }
                }
            }
        }
        if (kind === 0 || kind === 1) {
            if (init === void 0) {
                init = function(instance, init) {
                    return init;
                };
            } else if (typeof init !== "function") {
                var ownInitializers = init;
                init = function(instance, init) {
                    var value = init;
                    for(var i = 0; i < ownInitializers.length; i++){
                        value = ownInitializers[i].call(instance, value);
                    }
                    return value;
                };
            } else {
                var originalInitializer = init;
                init = function(instance, init) {
                    return originalInitializer.call(instance, init);
                };
            }
            ret.push(init);
        }
        if (kind !== 0) {
            if (kind === 1) {
                desc.get = value.get;
                desc.set = value.set;
            } else if (kind === 2) {
                desc.value = value;
            } else if (kind === 3) {
                desc.get = value;
            } else if (kind === 4) {
                desc.set = value;
            }
            if (isPrivate) {
                if (kind === 1) {
                    ret.push(function(instance, args) {
                        return value.get.call(instance, args);
                    });
                    ret.push(function(instance, args) {
                        return value.set.call(instance, args);
                    });
                } else if (kind === 2) {
                    ret.push(value);
                } else {
                    ret.push(function(instance, args) {
                        return value.call(instance, args);
                    });
                }
            } else {
                Object.defineProperty(base, name, desc);
            }
        }
    }
    function applyMemberDecs(Class, decInfos, metadata) {
        var ret = [];
        var protoInitializers;
        var staticInitializers;
        var existingProtoNonFields = new Map();
        var existingStaticNonFields = new Map();
        for(var i = 0; i < decInfos.length; i++){
            var decInfo = decInfos[i];
            if (!Array.isArray(decInfo)) continue;
            var kind = decInfo[1];
            var name = decInfo[2];
            var isPrivate = decInfo.length > 3;
            var isStatic = kind >= 5;
            var base;
            var initializers;
            if (isStatic) {
                base = Class;
                kind = kind - 5;
                staticInitializers = staticInitializers || [];
                initializers = staticInitializers;
            } else {
                base = Class.prototype;
                protoInitializers = protoInitializers || [];
                initializers = protoInitializers;
            }
            if (kind !== 0 && !isPrivate) {
                var existingNonFields = isStatic ? existingStaticNonFields : existingProtoNonFields;
                var existingKind = existingNonFields.get(name) || 0;
                if (existingKind === true || existingKind === 3 && kind !== 4 || existingKind === 4 && kind !== 3) {
                    throw new Error("Attempted to decorate a public method/accessor that has the same name as a previously decorated public method/accessor. This is not currently supported by the decorators plugin. Property name was: " + name);
                } else if (!existingKind && kind > 2) {
                    existingNonFields.set(name, kind);
                } else {
                    existingNonFields.set(name, true);
                }
            }
            applyMemberDec(ret, base, decInfo, name, kind, isStatic, isPrivate, initializers, metadata);
        }
        pushInitializers(ret, protoInitializers);
        pushInitializers(ret, staticInitializers);
        return ret;
    }
    function pushInitializers(ret, initializers) {
        if (initializers) {
            ret.push(function(instance) {
                for(var i = 0; i < initializers.length; i++){
                    initializers[i].call(instance);
                }
                return instance;
            });
        }
    }
    function applyClassDecs(targetClass, classDecs, metadata) {
        if (classDecs.length > 0) {
            var initializers = [];
            var newClass = targetClass;
            var name = targetClass.name;
            for(var i = classDecs.length - 1; i >= 0; i--){
                var decoratorFinishedRef = {
                    v: false
                };
                try {
                    var nextNewClass = classDecs[i](newClass, {
                        kind: "class",
                        name: name,
                        addInitializer: createAddInitializerMethod(initializers, decoratorFinishedRef),
                        metadata
                    });
                } finally{
                    decoratorFinishedRef.v = true;
                }
                if (nextNewClass !== undefined) {
                    assertValidReturnValue(10, nextNewClass);
                    newClass = nextNewClass;
                }
            }
            return [
                defineMetadata(newClass, metadata),
                function() {
                    for(var i = 0; i < initializers.length; i++){
                        initializers[i].call(newClass);
                    }
                }
            ];
        }
    }
    function defineMetadata(Class, metadata) {
        return Object.defineProperty(Class, Symbol.metadata || Symbol.for("Symbol.metadata"), {
            configurable: true,
            enumerable: true,
            value: metadata
        });
    }
    return function applyDecs2203R(targetClass, memberDecs, classDecs, parentClass) {
        if (parentClass !== void 0) {
            var parentMetadata = parentClass[Symbol.metadata || Symbol.for("Symbol.metadata")];
        }
        var metadata = Object.create(parentMetadata === void 0 ? null : parentMetadata);
        var e = applyMemberDecs(targetClass, memberDecs, metadata);
        if (!classDecs.length) defineMetadata(targetClass, metadata);
        return {
            e: e,
            get c () {
                return applyClassDecs(targetClass, classDecs, metadata);
            }
        };
    };
}
function _apply_decs_2203_r(targetClass, memberDecs, classDecs, parentClass) {
    return (_apply_decs_2203_r = applyDecs2203RFactory())(targetClass, memberDecs, classDecs, parentClass);
}
function _identity(x) {
    return x;
}
var _dec, _initClass, _ViElement, _dec1, _dec2, _dec3, _dec4, _dec5, _init_heading, _init_description, _init__hasAvatar, _init__hasTitleSlot, _init__hasDescriptionSlot, _initProto;
let _ViListItemMeta;
_dec = t('vi-list-item-meta'), _dec1 = n({
    type: String
}), _dec2 = n({
    type: String
}), _dec3 = r(), _dec4 = r(), _dec5 = r();
new class extends _identity {
    constructor(){
        super(_ViListItemMeta), _initClass();
    }
    static{
        class ViListItemMeta extends (_ViElement = ViElement) {
            static{
                ({ e: [_init_heading, _init_description, _init__hasAvatar, _init__hasTitleSlot, _init__hasDescriptionSlot, _initProto], c: [_ViListItemMeta, _initClass] } = _apply_decs_2203_r(this, [
                    [
                        _dec1,
                        1,
                        "heading"
                    ],
                    [
                        _dec2,
                        1,
                        "description"
                    ],
                    [
                        _dec3,
                        1,
                        "_hasAvatar"
                    ],
                    [
                        _dec4,
                        1,
                        "_hasTitleSlot"
                    ],
                    [
                        _dec5,
                        1,
                        "_hasDescriptionSlot"
                    ]
                ], [
                    _dec
                ], _ViElement));
            }
            static styles = i`
    ${r$1(metaStyles)}
  `;
            #___private_heading_1 = (_initProto(this), _init_heading(this, ''));
            get heading() {
                return this.#___private_heading_1;
            }
            set heading(_v) {
                this.#___private_heading_1 = _v;
            }
            #___private_description_2 = _init_description(this, '');
            get description() {
                return this.#___private_description_2;
            }
            set description(_v) {
                this.#___private_description_2 = _v;
            }
            #___private__hasAvatar_3 = _init__hasAvatar(this, false);
            get _hasAvatar() {
                return this.#___private__hasAvatar_3;
            }
            set _hasAvatar(_v) {
                this.#___private__hasAvatar_3 = _v;
            }
            #___private__hasTitleSlot_4 = _init__hasTitleSlot(this, false);
            get _hasTitleSlot() {
                return this.#___private__hasTitleSlot_4;
            }
            set _hasTitleSlot(_v) {
                this.#___private__hasTitleSlot_4 = _v;
            }
            #___private__hasDescriptionSlot_5 = _init__hasDescriptionSlot(this, false);
            get _hasDescriptionSlot() {
                return this.#___private__hasDescriptionSlot_5;
            }
            set _hasDescriptionSlot(_v) {
                this.#___private__hasDescriptionSlot_5 = _v;
            }
            _handleAvatarSlotChange(e) {
                const slot = e.target;
                this._hasAvatar = slot.assignedNodes({
                    flatten: true
                }).length > 0;
            }
            _handleTitleSlotChange(e) {
                const slot = e.target;
                this._hasTitleSlot = slot.assignedNodes({
                    flatten: true
                }).length > 0;
            }
            _handleDescriptionSlotChange(e) {
                const slot = e.target;
                this._hasDescriptionSlot = slot.assignedNodes({
                    flatten: true
                }).length > 0;
            }
            render() {
                const showTitle = Boolean(this.heading) || this._hasTitleSlot;
                const showDescription = Boolean(this.description) || this._hasDescriptionSlot;
                return b`
      <div class="vi-list-item-meta" part="meta">
        <div
          class="vi-list-item-meta__avatar"
          part="avatar"
          ?hidden=${!this._hasAvatar}
        >
          <slot
            name="avatar"
            @slotchange=${this._handleAvatarSlotChange}
          ></slot>
        </div>
        <div class="vi-list-item-meta__content" part="content">
          ${showTitle ? b`
                <div class="vi-list-item-meta__title" part="title">
                  <slot
                    name="title"
                    @slotchange=${this._handleTitleSlotChange}
                  >
                    ${this.heading}
                  </slot>
                </div>
              ` : b`<slot
                name="title"
                hidden
                @slotchange=${this._handleTitleSlotChange}
              ></slot>`}
          ${showDescription ? b`
                <div class="vi-list-item-meta__description" part="description">
                  <slot
                    name="description"
                    @slotchange=${this._handleDescriptionSlotChange}
                  >
                    ${this.description}
                  </slot>
                </div>
              ` : b`<slot
                name="description"
                hidden
                @slotchange=${this._handleDescriptionSlotChange}
              ></slot>`}
          ${!showTitle && !showDescription ? A : A}
        </div>
      </div>
    `;
            }
        }
    }
}();

const SAMPLE_SITES = [
    {
        id: 's-1',
        name: 'Site 001 — Boston General',
        region: 'North America',
        status: 'Active',
        subjects: 48
    },
    {
        id: 's-2',
        name: 'Site 002 — Zurich Med',
        region: 'Europe',
        status: 'Active',
        subjects: 32
    },
    {
        id: 's-3',
        name: 'Site 003 — Tokyo Central',
        region: 'APAC',
        status: 'Pending',
        subjects: 12
    },
    {
        id: 's-4',
        name: 'Site 004 — London Royal',
        region: 'Europe',
        status: 'Active',
        subjects: 27
    }
];
const meta = {
    title: 'Components/List',
    component: 'vi-list',
    tags: [
        'autodocs'
    ],
    parameters: {
        layout: 'padded'
    },
    argTypes: {
        layout: {
            control: 'radio',
            options: [
                'vertical',
                'grid'
            ]
        },
        size: {
            control: 'radio',
            options: [
                'sm',
                'md',
                'lg'
            ]
        },
        bordered: {
            control: 'boolean'
        },
        split: {
            control: 'boolean'
        },
        loading: {
            control: 'boolean'
        },
        showHeader: {
            control: 'boolean'
        },
        gridColumns: {
            control: 'number'
        }
    }
};
const Default = {
    args: {
        layout: 'vertical',
        size: 'md',
        bordered: true,
        split: true,
        loading: false,
        showHeader: false,
        gridColumns: 3
    },
    render: (args)=>b`
    <vi-list
      layout=${args['layout']}
      size=${args['size']}
      ?bordered=${args['bordered']}
      ?split=${args['split']}
      ?loading=${args['loading']}
      grid-columns=${args['gridColumns']}
    >
      ${args['showHeader'] ? b`<div slot="header">Clinical Study Sites</div>` : ''}
      ${SAMPLE_SITES.map((site)=>b`
          <vi-list-item id=${site.id} .data=${site} clickable>
            <vi-list-item-meta
              heading=${site.name}
              description=${site.region}
            ></vi-list-item-meta>
            <vi-badge
              slot="extra"
              variant=${site.status === 'Active' ? 'success' : 'warning'}
              dot
            >
              ${site.status}
            </vi-badge>
            <vi-kebab-menu
              slot="actions"
              aria-label=${`${site.name} actions`}
              .items=${[
                {
                    id: 'edit',
                    label: 'Edit Site'
                },
                {
                    id: 'audit',
                    label: 'View Audit Trail'
                }
            ]}
            ></vi-kebab-menu>
          </vi-list-item>
        `)}
      <div slot="footer">${SAMPLE_SITES.length} sites shown</div>
    </vi-list>
  `
};
const GridLayout = {
    render: ()=>b`
    <vi-list layout="grid" bordered grid-columns="2">
      <div slot="header">Sites Grid</div>
      ${SAMPLE_SITES.map((site)=>b`
          <vi-list-item id=${site.id} .data=${site} clickable>
            <vi-list-item-meta
              heading=${site.name}
              description=${`${site.region} · ${site.subjects} subjects`}
            ></vi-list-item-meta>
            <vi-tag slot="extra" variant="info" size="sm">
              ${site.status}
            </vi-tag>
          </vi-list-item>
        `)}
    </vi-list>
  `
};
const Loading = {
    render: ()=>b`
    <vi-list bordered loading>
      <div slot="header">Loading Sites</div>
    </vi-list>
  `
};
const Empty = {
    render: ()=>b`
    <vi-list bordered empty-text="No matching sites found.">
      <div slot="header">Sites</div>
    </vi-list>
  `
};
function makePageItems(page, pageSize) {
    const start = (page - 1) * pageSize;
    return Array.from({
        length: pageSize
    }, (_, i)=>{
        const n = start + i + 1;
        return {
            id: `item-${n}`,
            name: `Site ${String(n).padStart(3, '0')}`,
            region: n % 2 === 0 ? 'Europe' : 'North America',
            status: n % 3 === 0 ? 'Pending' : 'Active',
            subjects: n * 7 % 90
        };
    });
}
const InfiniteScrollWithTemplate = {
    name: 'Infinite Scroll (itemTemplate)',
    render: ()=>{
        const pageSize = 10;
        const maxPages = 4;
        let currentPage = 1;
        let loadedItems = makePageItems(1, pageSize);
        const handleScroll = (e)=>{
            const list = e.target;
            const readout = list.parentElement?.querySelector('.scroll-readout');
            if (readout) {
                readout.textContent = `Last event → direction: "${e.detail.direction}", page: ${e.detail.page}, pageSize: ${e.detail.pageSize}`;
            }
            if (e.detail.direction !== 'down' || currentPage >= maxPages) return;
            list.infiniteScrollConfig = {
                ...list.infiniteScrollConfig,
                loading: true
            };
            setTimeout(()=>{
                currentPage += 1;
                loadedItems = [
                    ...loadedItems,
                    ...makePageItems(currentPage, pageSize)
                ];
                list.items = loadedItems;
                const nextCfg = {
                    enabled: true,
                    offset: 80,
                    page: currentPage,
                    pageSize,
                    hasMore: currentPage < maxPages,
                    loading: false,
                    direction: 'both',
                    debounceMs: 120
                };
                list.infiniteScrollConfig = nextCfg;
            }, 450);
        };
        const initialConfig = {
            enabled: true,
            offset: 80,
            page: currentPage,
            pageSize,
            hasMore: true,
            loading: false,
            direction: 'both',
            debounceMs: 120
        };
        return b`
      <div
        style="display: flex; flex-direction: column; gap: 10px; max-width: 560px;"
      >
        <div
          class="scroll-readout"
          style="font-size: 13px; color: var(--vi-text-secondary);"
        >
          Scroll down within 80px of the bottom to load the next page.
        </div>
        <vi-list
          bordered
          max-height="320px"
          .items=${loadedItems}
          .itemTemplate=${(item)=>b`
            <vi-list-item id=${item.id} .data=${item} split clickable>
              <vi-list-item-meta
                heading=${item.name}
                description=${`${item.region} · ${item.subjects} subjects`}
              ></vi-list-item-meta>
              <vi-badge
                slot="extra"
                variant=${item.status === 'Active' ? 'success' : 'warning'}
                dot
              >
                ${item.status}
              </vi-badge>
            </vi-list-item>
          `}
          .infiniteScrollConfig=${initialConfig}
          @vi-list-scroll=${handleScroll}
        >
          <div slot="header">Paginated Sites (Infinite Scroll)</div>
        </vi-list>
      </div>
    `;
    }
};
const Virtualized10k = {
    name: 'Virtualized (10,000 items)',
    render: ()=>{
        const items = makePageItems(1, 10000);
        return b`
      <div
        style="display: flex; flex-direction: column; gap: 10px; max-width: 560px;"
      >
        <div style="font-size: 13px; color: var(--vi-text-secondary);">
          10,000 items rendered with opt-in <code>virtualized</code> mode (only
          visible rows mounted in DOM).
        </div>
        <vi-list
          bordered
          virtualized
          max-height="360px"
          .items=${items}
          .itemTemplate=${(item)=>b`
            <vi-list-item id=${item.id} .data=${item} split clickable>
              <vi-list-item-meta
                heading=${item.name}
                description=${`${item.region} · ${item.subjects} subjects`}
              ></vi-list-item-meta>
              <vi-badge
                slot="extra"
                variant=${item.status === 'Active' ? 'success' : 'warning'}
                dot
              >
                ${item.status}
              </vi-badge>
            </vi-list-item>
          `}
        ></vi-list>
      </div>
    `;
    }
};
const MultipleSelection = {
    render: ()=>{
        const items = makePageItems(1, 8);
        return b`
      <div style="max-width: 640px; display: grid; gap: 12px;">
        <div
          id="multiple-selection-output"
          style="font-size: 13px; color: var(--vi-text-secondary); padding: 8px 12px; border: 1px solid var(--vi-border-02); border-radius: 6px;"
        >
          Click rows to toggle selection.
        </div>
        <vi-list
          bordered
          multiple
          .items=${items}
          .selectedIds=${[]}
          .itemTemplate=${(item)=>b`
            <vi-list-item id=${item.id} .data=${item} split clickable>
              <vi-list-item-meta
                heading=${item.name}
                description=${`${item.region} · ${item.subjects} subjects`}
              ></vi-list-item-meta>
              <vi-badge
                slot="extra"
                variant=${item.status === 'Active' ? 'success' : 'warning'}
                dot
              >
                ${item.status}
              </vi-badge>
            </vi-list-item>
          `}
          @vi-list-selection-change=${(e)=>{
            const output = document.getElementById('multiple-selection-output');
            if (output) {
                const { selectedIds, selectedId, selected, mode, data } = e.detail;
                output.textContent = `mode=${mode} | toggled=${selectedId} (selected=${selected}) | data=${data?.name ?? '—'} | selectedIds=[${selectedIds.join(', ')}]`;
            }
        }}
        ></vi-list>
      </div>
    `;
    }
};
const CustomItemTemplateKeyboard = {
    name: 'Custom Item Template (Keyboard & Actions)',
    render: ()=>{
        const items = makePageItems(1, 5);
        const menuItems = [
            {
                id: 'view',
                label: 'View details'
            },
            {
                id: 'edit',
                label: 'Edit site'
            },
            {
                id: 'assign',
                label: 'Assign investigators'
            },
            {
                id: 'export',
                label: 'Export subjects'
            },
            {
                id: 'audit',
                label: 'View audit log'
            },
            {
                id: 'lock',
                label: 'Lock site',
                disabled: true
            },
            {
                id: 'divider-1',
                label: '',
                divider: true
            },
            {
                id: 'archive',
                label: 'Archive',
                danger: true
            }
        ];
        return b`
      <div style="max-width: 640px; display: grid; gap: 12px;">
        <div
          id="custom-template-kb-output"
          style="font-size: 13px; color: var(--vi-text-secondary); padding: 8px 12px; border: 1px solid var(--vi-border-02); border-radius: 6px;"
        >
          Use ArrowUp/ArrowDown/Home/End/Enter/Space on rows, or open a row's kebab menu to verify arrows stay inside the menu.
        </div>
        <vi-list
          bordered
          .items=${items}
          .itemTemplate=${(item)=>b`
            <vi-list-item id=${item.id} .data=${item} clickable>
              <vi-list-item-meta
                heading=${item.name}
                description=${`${item.region} · ${item.subjects} subjects`}
              ></vi-list-item-meta>
              <vi-kebab-menu
                slot="actions"
                aria-label=${`Actions for ${item.name}`}
                .items=${menuItems}
                @vi-kebab-menu-select=${(e)=>{
                const output = document.getElementById('custom-template-kb-output');
                if (output) {
                    output.textContent = `Action "${e.detail.id}" triggered on ${item.name}`;
                }
            }}
              ></vi-kebab-menu>
            </vi-list-item>
          `}
          @vi-list-selection-change=${(e)=>{
            const output = document.getElementById('custom-template-kb-output');
            if (output) {
                output.textContent = `Selected row: ${e.detail.data?.name ?? e.detail.selectedId}`;
            }
        }}
        ></vi-list>
      </div>
    `;
    }
};
Default.parameters = {
    ...Default.parameters,
    docs: {
        ...Default.parameters?.docs,
        source: {
            originalSource: "{\n  args: {\n    layout: 'vertical',\n    size: 'md',\n    bordered: true,\n    split: true,\n    loading: false,\n    showHeader: false,\n    gridColumns: 3\n  },\n  render: args => html`\n    <vi-list\n      layout=${args['layout']}\n      size=${args['size']}\n      ?bordered=${args['bordered']}\n      ?split=${args['split']}\n      ?loading=${args['loading']}\n      grid-columns=${args['gridColumns']}\n    >\n      ${args['showHeader'] ? html`<div slot=\"header\">Clinical Study Sites</div>` : ''}\n      ${SAMPLE_SITES.map(site => html`\n          <vi-list-item id=${site.id} .data=${site} clickable>\n            <vi-list-item-meta\n              heading=${site.name}\n              description=${site.region}\n            ></vi-list-item-meta>\n            <vi-badge\n              slot=\"extra\"\n              variant=${site.status === 'Active' ? 'success' : 'warning'}\n              dot\n            >\n              ${site.status}\n            </vi-badge>\n            <vi-kebab-menu\n              slot=\"actions\"\n              aria-label=${`${site.name} actions`}\n              .items=${[{\n    id: 'edit',\n    label: 'Edit Site'\n  }, {\n    id: 'audit',\n    label: 'View Audit Trail'\n  }]}\n            ></vi-kebab-menu>\n          </vi-list-item>\n        `)}\n      <div slot=\"footer\">${SAMPLE_SITES.length} sites shown</div>\n    </vi-list>\n  `\n}",
            ...Default.parameters?.docs?.source
        }
    }
};
GridLayout.parameters = {
    ...GridLayout.parameters,
    docs: {
        ...GridLayout.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <vi-list layout=\"grid\" bordered grid-columns=\"2\">\n      <div slot=\"header\">Sites Grid</div>\n      ${SAMPLE_SITES.map(site => html`\n          <vi-list-item id=${site.id} .data=${site} clickable>\n            <vi-list-item-meta\n              heading=${site.name}\n              description=${`${site.region} \xB7 ${site.subjects} subjects`}\n            ></vi-list-item-meta>\n            <vi-tag slot=\"extra\" variant=\"info\" size=\"sm\">\n              ${site.status}\n            </vi-tag>\n          </vi-list-item>\n        `)}\n    </vi-list>\n  `\n}",
            ...GridLayout.parameters?.docs?.source
        }
    }
};
Loading.parameters = {
    ...Loading.parameters,
    docs: {
        ...Loading.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <vi-list bordered loading>\n      <div slot=\"header\">Loading Sites</div>\n    </vi-list>\n  `\n}",
            ...Loading.parameters?.docs?.source
        }
    }
};
Empty.parameters = {
    ...Empty.parameters,
    docs: {
        ...Empty.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <vi-list bordered empty-text=\"No matching sites found.\">\n      <div slot=\"header\">Sites</div>\n    </vi-list>\n  `\n}",
            ...Empty.parameters?.docs?.source
        }
    }
};
InfiniteScrollWithTemplate.parameters = {
    ...InfiniteScrollWithTemplate.parameters,
    docs: {
        ...InfiniteScrollWithTemplate.parameters?.docs,
        source: {
            originalSource: "{\n  name: 'Infinite Scroll (itemTemplate)',\n  render: () => {\n    const pageSize = 10;\n    const maxPages = 4;\n    let currentPage = 1;\n    let loadedItems = makePageItems(1, pageSize);\n    const handleScroll = (e: CustomEvent<ViListScrollEventDetail>) => {\n      const list = e.target as ViList<SiteItem>;\n      const readout = list.parentElement?.querySelector('.scroll-readout');\n      if (readout) {\n        readout.textContent = `Last event \u2192 direction: \"${e.detail.direction}\", page: ${e.detail.page}, pageSize: ${e.detail.pageSize}`;\n      }\n      if (e.detail.direction !== 'down' || currentPage >= maxPages) return;\n      list.infiniteScrollConfig = {\n        ...list.infiniteScrollConfig,\n        loading: true\n      };\n      setTimeout(() => {\n        currentPage += 1;\n        loadedItems = [...loadedItems, ...makePageItems(currentPage, pageSize)];\n        list.items = loadedItems;\n        const nextCfg: ViListInfiniteScrollConfig = {\n          enabled: true,\n          offset: 80,\n          page: currentPage,\n          pageSize,\n          hasMore: currentPage < maxPages,\n          loading: false,\n          direction: 'both',\n          debounceMs: 120\n        };\n        list.infiniteScrollConfig = nextCfg;\n      }, 450);\n    };\n    const initialConfig: ViListInfiniteScrollConfig = {\n      enabled: true,\n      offset: 80,\n      page: currentPage,\n      pageSize,\n      hasMore: true,\n      loading: false,\n      direction: 'both',\n      debounceMs: 120\n    };\n    return html`\n      <div\n        style=\"display: flex; flex-direction: column; gap: 10px; max-width: 560px;\"\n      >\n        <div\n          class=\"scroll-readout\"\n          style=\"font-size: 13px; color: var(--vi-text-secondary);\"\n        >\n          Scroll down within 80px of the bottom to load the next page.\n        </div>\n        <vi-list\n          bordered\n          max-height=\"320px\"\n          .items=${loadedItems}\n          .itemTemplate=${(item: SiteItem) => html`\n            <vi-list-item id=${item.id} .data=${item} split clickable>\n              <vi-list-item-meta\n                heading=${item.name}\n                description=${`${item.region} \xB7 ${item.subjects} subjects`}\n              ></vi-list-item-meta>\n              <vi-badge\n                slot=\"extra\"\n                variant=${item.status === 'Active' ? 'success' : 'warning'}\n                dot\n              >\n                ${item.status}\n              </vi-badge>\n            </vi-list-item>\n          `}\n          .infiniteScrollConfig=${initialConfig}\n          @vi-list-scroll=${handleScroll}\n        >\n          <div slot=\"header\">Paginated Sites (Infinite Scroll)</div>\n        </vi-list>\n      </div>\n    `;\n  }\n}",
            ...InfiniteScrollWithTemplate.parameters?.docs?.source
        }
    }
};
Virtualized10k.parameters = {
    ...Virtualized10k.parameters,
    docs: {
        ...Virtualized10k.parameters?.docs,
        source: {
            originalSource: "{\n  name: 'Virtualized (10,000 items)',\n  render: () => {\n    const items = makePageItems(1, 10000);\n    return html`\n      <div\n        style=\"display: flex; flex-direction: column; gap: 10px; max-width: 560px;\"\n      >\n        <div style=\"font-size: 13px; color: var(--vi-text-secondary);\">\n          10,000 items rendered with opt-in <code>virtualized</code> mode (only\n          visible rows mounted in DOM).\n        </div>\n        <vi-list\n          bordered\n          virtualized\n          max-height=\"360px\"\n          .items=${items}\n          .itemTemplate=${(item: SiteItem) => html`\n            <vi-list-item id=${item.id} .data=${item} split clickable>\n              <vi-list-item-meta\n                heading=${item.name}\n                description=${`${item.region} \xB7 ${item.subjects} subjects`}\n              ></vi-list-item-meta>\n              <vi-badge\n                slot=\"extra\"\n                variant=${item.status === 'Active' ? 'success' : 'warning'}\n                dot\n              >\n                ${item.status}\n              </vi-badge>\n            </vi-list-item>\n          `}\n        ></vi-list>\n      </div>\n    `;\n  }\n}",
            ...Virtualized10k.parameters?.docs?.source
        }
    }
};
MultipleSelection.parameters = {
    ...MultipleSelection.parameters,
    docs: {
        ...MultipleSelection.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => {\n    const items = makePageItems(1, 8);\n    return html`\n      <div style=\"max-width: 640px; display: grid; gap: 12px;\">\n        <div\n          id=\"multiple-selection-output\"\n          style=\"font-size: 13px; color: var(--vi-text-secondary); padding: 8px 12px; border: 1px solid var(--vi-border-02); border-radius: 6px;\"\n        >\n          Click rows to toggle selection.\n        </div>\n        <vi-list\n          bordered\n          multiple\n          .items=${items}\n          .selectedIds=${[]}\n          .itemTemplate=${(item: SiteItem) => html`\n            <vi-list-item id=${item.id} .data=${item} split clickable>\n              <vi-list-item-meta\n                heading=${item.name}\n                description=${`${item.region} \xB7 ${item.subjects} subjects`}\n              ></vi-list-item-meta>\n              <vi-badge\n                slot=\"extra\"\n                variant=${item.status === 'Active' ? 'success' : 'warning'}\n                dot\n              >\n                ${item.status}\n              </vi-badge>\n            </vi-list-item>\n          `}\n          @vi-list-selection-change=${(e: CustomEvent<{\n      selectedIds: string[];\n      selectedId: string;\n      selected: boolean;\n      data?: SiteItem;\n      mode: 'single' | 'multiple';\n    }>) => {\n      const output = document.getElementById('multiple-selection-output');\n      if (output) {\n        const {\n          selectedIds,\n          selectedId,\n          selected,\n          mode,\n          data\n        } = e.detail;\n        output.textContent = `mode=${mode} | toggled=${selectedId} (selected=${selected}) | data=${data?.name ?? '\u2014'} | selectedIds=[${selectedIds.join(', ')}]`;\n      }\n    }}\n        ></vi-list>\n      </div>\n    `;\n  }\n}",
            ...MultipleSelection.parameters?.docs?.source
        }
    }
};
CustomItemTemplateKeyboard.parameters = {
    ...CustomItemTemplateKeyboard.parameters,
    docs: {
        ...CustomItemTemplateKeyboard.parameters?.docs,
        source: {
            originalSource: "{\n  name: 'Custom Item Template (Keyboard & Actions)',\n  render: () => {\n    const items = makePageItems(1, 5);\n    const menuItems = [{\n      id: 'view',\n      label: 'View details'\n    }, {\n      id: 'edit',\n      label: 'Edit site'\n    }, {\n      id: 'assign',\n      label: 'Assign investigators'\n    }, {\n      id: 'export',\n      label: 'Export subjects'\n    }, {\n      id: 'audit',\n      label: 'View audit log'\n    }, {\n      id: 'lock',\n      label: 'Lock site',\n      disabled: true\n    }, {\n      id: 'divider-1',\n      label: '',\n      divider: true\n    }, {\n      id: 'archive',\n      label: 'Archive',\n      danger: true\n    }];\n    return html`\n      <div style=\"max-width: 640px; display: grid; gap: 12px;\">\n        <div\n          id=\"custom-template-kb-output\"\n          style=\"font-size: 13px; color: var(--vi-text-secondary); padding: 8px 12px; border: 1px solid var(--vi-border-02); border-radius: 6px;\"\n        >\n          Use ArrowUp/ArrowDown/Home/End/Enter/Space on rows, or open a row's kebab menu to verify arrows stay inside the menu.\n        </div>\n        <vi-list\n          bordered\n          .items=${items}\n          .itemTemplate=${(item: SiteItem) => html`\n            <vi-list-item id=${item.id} .data=${item} clickable>\n              <vi-list-item-meta\n                heading=${item.name}\n                description=${`${item.region} \xB7 ${item.subjects} subjects`}\n              ></vi-list-item-meta>\n              <vi-kebab-menu\n                slot=\"actions\"\n                aria-label=${`Actions for ${item.name}`}\n                .items=${menuItems}\n                @vi-kebab-menu-select=${(e: CustomEvent<{\n      id: string;\n    }>) => {\n      const output = document.getElementById('custom-template-kb-output');\n      if (output) {\n        output.textContent = `Action \"${e.detail.id}\" triggered on ${item.name}`;\n      }\n    }}\n              ></vi-kebab-menu>\n            </vi-list-item>\n          `}\n          @vi-list-selection-change=${(e: CustomEvent<{\n      selectedId: string;\n      data?: SiteItem;\n    }>) => {\n      const output = document.getElementById('custom-template-kb-output');\n      if (output) {\n        output.textContent = `Selected row: ${e.detail.data?.name ?? e.detail.selectedId}`;\n      }\n    }}\n        ></vi-list>\n      </div>\n    `;\n  }\n}",
            ...CustomItemTemplateKeyboard.parameters?.docs?.source
        }
    }
};
const __namedExportsOrder = ["Default","GridLayout","Loading","Empty","InfiniteScrollWithTemplate","Virtualized10k","MultipleSelection","CustomItemTemplateKeyboard"];

export { CustomItemTemplateKeyboard, Default, Empty, GridLayout, InfiniteScrollWithTemplate, Loading, MultipleSelection, Virtualized10k, __namedExportsOrder, meta as default };
