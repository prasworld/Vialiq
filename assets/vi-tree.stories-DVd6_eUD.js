import { r as r$1, i, b, A } from './iframe-l486jnTO.js';
import { V as ViElement, t, n } from './vi-element-GsgJXLAF.js';
import { r } from './state-64-hO1eD.js';
import { e } from './class-map-CyMcwMt2.js';
import { o } from './style-map-BBIVpHmn.js';
import { v as virtualize } from './virtualize-Cic_i4wB.js';
import './vi-checkbox-DFKOcON9.js';
import './vi-icon-CWPmeyED.js';
import './vi-spin-B2SJRdYF.js';
import './vi-input-8utvvgrj.js';
import './preload-helper-D5QYaGzd.js';
import './directive-BKuZRRPO.js';
import './repeat-CCosFJoy.js';
import './focusable-mixin-DkKvOjpm.js';
import './validity-mixin-FxCwlxTo.js';
import './registry-CeXOZkT9.js';
import './if-non-empty-Cjf3gLpo.js';
import './if-defined-C7qAl9BB.js';

const treeStyles = "@charset \"UTF-8\";@layer reset,components,utilities;:root[data-theme=light],[data-theme=light]{color-scheme:light}:root[data-theme=dark],[data-theme=dark]{color-scheme:dark}@layer utilities{.vi-scrollbar{scrollbar-width:thin;scrollbar-color:var(--vi-scrollbar-thumb, var(--vi-color-grey-400, #bdbdbd)) var(--vi-scrollbar-track, transparent)}.vi-scrollbar::-webkit-scrollbar{width:var(--vi-scrollbar-size, 8px);height:var(--vi-scrollbar-size, 8px)}.vi-scrollbar::-webkit-scrollbar-track{background:var(--vi-scrollbar-track, transparent)}.vi-scrollbar::-webkit-scrollbar-thumb{background-color:var(--vi-scrollbar-thumb, var(--vi-color-grey-400, #bdbdbd));border-radius:var(--vi-border-radius-full, var(--vi-border-radius-full, 9999px));border:2px solid transparent;background-clip:content-box}.vi-scrollbar::-webkit-scrollbar-thumb:hover{background-color:var(--vi-scrollbar-thumb-hover, var(--vi-color-grey-600, #757575))}}:root[data-theme=dark],:root[data-theme=dark] *,[data-theme=dark],[data-theme=dark] *{scrollbar-width:thin;scrollbar-color:var(--vi-scrollbar-thumb, var(--vi-border-03, #e0e0e0)) var(--vi-scrollbar-track, transparent)}@layer components{.vi-tree{display:flex;flex-direction:column;box-sizing:border-box;width:100%;margin:0;padding:var(--vi-tree-padding, var(--vi-spacing-xs, .5rem));background-color:var(--vi-tree-bg, var(--vi-layer-01, #ffffff));color:var(--vi-tree-color, var(--vi-text-primary, #111827));font-family:var(--vi-tree-font-family, var(--vi-font-family-base, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif));font-size:var(--vi-tree-font-size, var(--vi-font-size-sm, .8125rem));line-height:var(--vi-line-height-normal, 1.5715);overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--vi-scrollbar-thumb, var(--vi-color-grey-400, #bdbdbd)) var(--vi-scrollbar-track, transparent)}.vi-tree::-webkit-scrollbar{width:var(--vi-scrollbar-size, 8px);height:var(--vi-scrollbar-size, 8px)}.vi-tree::-webkit-scrollbar-track{background:var(--vi-scrollbar-track, transparent)}.vi-tree::-webkit-scrollbar-thumb{background-color:var(--vi-scrollbar-thumb, var(--vi-color-grey-400, #bdbdbd));border-radius:var(--vi-border-radius-full, var(--vi-border-radius-full, 9999px));border:2px solid transparent;background-clip:content-box}.vi-tree::-webkit-scrollbar-thumb:hover{background-color:var(--vi-scrollbar-thumb-hover, var(--vi-color-grey-600, #757575))}.vi-tree--lines .vi-tree-node{gap:0}.vi-tree--lines .vi-tree-node__switcher{margin-right:var(--vi-spacing-xs, .5rem)}.vi-tree--lines .vi-tree-node__indent{display:inline-flex;align-self:stretch;flex-shrink:0;margin-top:-.25rem;margin-bottom:-.25rem}.vi-tree--lines .vi-tree-node__line{position:relative;display:inline-block;width:1.125rem;height:100%;flex-shrink:0}.vi-tree--lines .vi-tree-node__line:before{content:\"\";position:absolute;top:-.375rem;bottom:0;left:.625rem;width:1px;background-color:var(--vi-tree-line-color, var(--vi-border-02, #eeeeee))}.vi-tree--lines .vi-tree-node__line--last:not(.vi-tree-node__line--current):before{display:none}.vi-tree--lines .vi-tree-node__line--current.vi-tree-node__line--last:before{bottom:50%}.vi-tree--lines .vi-tree-node__line--current:after{content:\"\";position:absolute;top:50%;left:.625rem;width:.5rem;height:1px;background-color:var(--vi-tree-line-color, var(--vi-border-02, #eeeeee))}.vi-tree--lines .vi-tree-node:has(.vi-tree-node__switcher--leaf) .vi-tree-node__line--current:after{width:1.5rem}.vi-tree__empty{padding:var(--vi-spacing-md, 1rem);color:var(--vi-text-secondary, #4b5563);text-align:center;font-size:var(--vi-font-size-sm, .8125rem)}.vi-tree-node__highlight{background-color:var(--vi-tree-highlight-bg, var(--vi-typeahead-highlight-bg, #ebf5ff));color:var(--vi-tree-highlight-color, var(--vi-typeahead-highlight-color, #3676d0));border-radius:var(--vi-border-radius-sm, 4px);padding:0 .0625rem}.vi-tree-node{display:flex;align-items:center;gap:var(--vi-spacing-xs, .5rem);min-height:var(--vi-tree-node-min-height, 2rem);padding:var(--vi-tree-node-padding, .25rem var(--vi-spacing-sm, .75rem));border-radius:var(--vi-tree-node-radius, var(--vi-border-radius-sm, 4px));cursor:pointer;-webkit-user-select:none;user-select:none;color:var(--vi-tree-node-color, var(--vi-text-primary, #111827));transition:background-color .12s ease}.vi-tree-node:hover:not(.vi-tree-node--disabled){background-color:var(--vi-tree-node-hover-bg, var(--vi-layer-hover-01, #f3f4f6))}.vi-tree-node:focus-visible{outline:var(--vi-border-width-base, 2px) solid var(--vi-focus, var(--vi-focus, #3676d0));outline-offset:-2px}.vi-tree-node--selected{background-color:var(--vi-tree-node-selected-bg, var(--vi-bg-info, #e3f2fd))}.vi-tree-node--selected:hover:not(.vi-tree-node--disabled){background-color:var(--vi-tree-node-selected-bg, var(--vi-bg-info, #e3f2fd));filter:brightness(.96)}.vi-tree-node--disabled{opacity:.45;cursor:not-allowed}.vi-tree-node--dragging{opacity:.5}.vi-tree-node--drop-before{box-shadow:inset 0 2px 0 0 var(--vi-tree-drop-color, var(--vi-focus, #3676d0))}.vi-tree-node--drop-after{box-shadow:inset 0 -2px 0 0 var(--vi-tree-drop-color, var(--vi-focus, #3676d0))}.vi-tree-node--drop-inside{outline:var(--vi-border-width-base, 2px) solid var(--vi-tree-drop-color, var(--vi-focus, #3676d0));outline-offset:-2px;background-color:var(--vi-tree-drop-bg, var(--vi-bg-info, #e3f2fd))}.vi-tree-node__indent{display:inline-block;flex-shrink:0}.vi-tree-node__switcher{display:inline-flex;align-items:center;justify-content:center;width:1.25rem;height:1.25rem;padding:0;border:none;background:transparent;color:var(--vi-text-secondary, #4b5563);cursor:pointer;flex-shrink:0;border-radius:var(--vi-border-radius-sm, 4px);transition:transform .15s ease}.vi-tree-node__switcher:hover:not(:disabled){color:var(--vi-text-primary, #111827);background-color:var(--vi-layer-hover-02, #e5e7eb)}.vi-tree-node__switcher--expanded svg{transform:rotate(90deg)}.vi-tree-node__switcher--leaf{visibility:hidden;pointer-events:none}.vi-tree-node__checkbox{width:1rem;height:1rem;margin:0;accent-color:var(--vi-color-primary, var(--vi-color-primary, #3676d0));cursor:pointer;flex-shrink:0}.vi-tree-node__icon{display:inline-flex;align-items:center;justify-content:center;color:var(--vi-text-secondary, #4b5563);flex-shrink:0}.vi-tree-node__label{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}@media(prefers-reduced-motion:reduce){.vi-tree-node,.vi-tree-node__switcher{transition:none}}}:host{display:block;width:100%;box-sizing:border-box}:host([hidden]){display:none!important}";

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
var _dec, _initClass, _ViElement, _dec1, _dec2, _dec3, _dec4, _dec5, _dec6, _dec7, _dec8, _dec9, _dec10, _dec11, _dec12, _dec13, _dec14, _dec15, _dec16, _dec17, _dec18, _dec19, _dec20, _dec21, _dec22, _dec23, _dec24, _dec25, _dec26, _init_nodes, _init_expandedIds, _init_defaultExpandAll, _init_selectable, _init_multiple, _init_selectedId, _init_selectedIds, _init_checkable, _init_checkedIds, _init_checkStrictly, _init_showIcons, _init_emptyText, _init_accessibleName, _init_searchQuery, _init_filterFn, _init_loadChildren, _init_showLines, _init_expandOnClick, _init_draggableNodes, _init_virtualized, _init__activeId, _init__loadingIds, _init__loadedChildren, _init__draggedId, _init__dropTargetId, _init__dropPosition, _initProto;
let _ViTree;
_dec = t('vi-tree'), _dec1 = n({
    attribute: false
}), _dec2 = n({
    attribute: false
}), _dec3 = n({
    type: Boolean,
    attribute: 'default-expand-all'
}), _dec4 = n({
    type: Boolean,
    reflect: true
}), _dec5 = n({
    type: Boolean,
    reflect: true
}), _dec6 = n({
    type: String,
    attribute: 'selected-id',
    reflect: true
}), _dec7 = n({
    attribute: false
}), _dec8 = n({
    type: Boolean,
    reflect: true
}), _dec9 = n({
    attribute: false
}), _dec10 = n({
    type: Boolean,
    attribute: 'check-strictly'
}), _dec11 = n({
    type: Boolean,
    attribute: 'show-icons'
}), _dec12 = n({
    type: String,
    attribute: 'empty-text'
}), _dec13 = n({
    type: String,
    attribute: 'accessible-name'
}), _dec14 = n({
    type: String,
    attribute: 'search-query'
}), _dec15 = n({
    attribute: false
}), _dec16 = n({
    attribute: false
}), _dec17 = n({
    type: Boolean,
    attribute: 'show-lines',
    reflect: true
}), _dec18 = n({
    type: Boolean,
    attribute: 'expand-on-click'
}), _dec19 = n({
    type: Boolean,
    attribute: 'draggable-nodes',
    reflect: true
}), _dec20 = n({
    type: Boolean,
    reflect: true
}), _dec21 = r(), _dec22 = r(), _dec23 = r(), _dec24 = r(), _dec25 = r(), _dec26 = r();
new class extends _identity {
    constructor(){
        super(_ViTree), _initClass();
    }
    static{
        class ViTree extends (_ViElement = ViElement) {
            static{
                ({ e: [_init_nodes, _init_expandedIds, _init_defaultExpandAll, _init_selectable, _init_multiple, _init_selectedId, _init_selectedIds, _init_checkable, _init_checkedIds, _init_checkStrictly, _init_showIcons, _init_emptyText, _init_accessibleName, _init_searchQuery, _init_filterFn, _init_loadChildren, _init_showLines, _init_expandOnClick, _init_draggableNodes, _init_virtualized, _init__activeId, _init__loadingIds, _init__loadedChildren, _init__draggedId, _init__dropTargetId, _init__dropPosition, _initProto], c: [_ViTree, _initClass] } = _apply_decs_2203_r(this, [
                    [
                        _dec1,
                        1,
                        "nodes"
                    ],
                    [
                        _dec2,
                        1,
                        "expandedIds"
                    ],
                    [
                        _dec3,
                        1,
                        "defaultExpandAll"
                    ],
                    [
                        _dec4,
                        1,
                        "selectable"
                    ],
                    [
                        _dec5,
                        1,
                        "multiple"
                    ],
                    [
                        _dec6,
                        1,
                        "selectedId"
                    ],
                    [
                        _dec7,
                        1,
                        "selectedIds"
                    ],
                    [
                        _dec8,
                        1,
                        "checkable"
                    ],
                    [
                        _dec9,
                        1,
                        "checkedIds"
                    ],
                    [
                        _dec10,
                        1,
                        "checkStrictly"
                    ],
                    [
                        _dec11,
                        1,
                        "showIcons"
                    ],
                    [
                        _dec12,
                        1,
                        "emptyText"
                    ],
                    [
                        _dec13,
                        1,
                        "accessibleName"
                    ],
                    [
                        _dec14,
                        1,
                        "searchQuery"
                    ],
                    [
                        _dec15,
                        1,
                        "filterFn"
                    ],
                    [
                        _dec16,
                        1,
                        "loadChildren"
                    ],
                    [
                        _dec17,
                        1,
                        "showLines"
                    ],
                    [
                        _dec18,
                        1,
                        "expandOnClick"
                    ],
                    [
                        _dec19,
                        1,
                        "draggableNodes"
                    ],
                    [
                        _dec20,
                        1,
                        "virtualized"
                    ],
                    [
                        _dec21,
                        1,
                        "_activeId"
                    ],
                    [
                        _dec22,
                        1,
                        "_loadingIds"
                    ],
                    [
                        _dec23,
                        1,
                        "_loadedChildren"
                    ],
                    [
                        _dec24,
                        1,
                        "_draggedId"
                    ],
                    [
                        _dec25,
                        1,
                        "_dropTargetId"
                    ],
                    [
                        _dec26,
                        1,
                        "_dropPosition"
                    ]
                ], [
                    _dec
                ], _ViElement));
            }
            static styles = i`
    ${r$1(treeStyles)}
  `;
            #___private_nodes_1 = (_initProto(this), _init_nodes(this, []));
            get nodes() {
                return this.#___private_nodes_1;
            }
            set nodes(_v) {
                this.#___private_nodes_1 = _v;
            }
            #___private_expandedIds_2 = _init_expandedIds(this, []);
            get expandedIds() {
                return this.#___private_expandedIds_2;
            }
            set expandedIds(_v) {
                this.#___private_expandedIds_2 = _v;
            }
            #___private_defaultExpandAll_3 = _init_defaultExpandAll(this, false);
            get defaultExpandAll() {
                return this.#___private_defaultExpandAll_3;
            }
            set defaultExpandAll(_v) {
                this.#___private_defaultExpandAll_3 = _v;
            }
            #___private_selectable_4 = _init_selectable(this, true);
            get selectable() {
                return this.#___private_selectable_4;
            }
            set selectable(_v) {
                this.#___private_selectable_4 = _v;
            }
            #___private_multiple_5 = _init_multiple(this, false);
            get multiple() {
                return this.#___private_multiple_5;
            }
            set multiple(_v) {
                this.#___private_multiple_5 = _v;
            }
            #___private_selectedId_6 = _init_selectedId(this, '');
            get selectedId() {
                return this.#___private_selectedId_6;
            }
            set selectedId(_v) {
                this.#___private_selectedId_6 = _v;
            }
            #___private_selectedIds_7 = _init_selectedIds(this, []);
            get selectedIds() {
                return this.#___private_selectedIds_7;
            }
            set selectedIds(_v) {
                this.#___private_selectedIds_7 = _v;
            }
            #___private_checkable_8 = _init_checkable(this, false);
            get checkable() {
                return this.#___private_checkable_8;
            }
            set checkable(_v) {
                this.#___private_checkable_8 = _v;
            }
            #___private_checkedIds_9 = _init_checkedIds(this, []);
            get checkedIds() {
                return this.#___private_checkedIds_9;
            }
            set checkedIds(_v) {
                this.#___private_checkedIds_9 = _v;
            }
            #___private_checkStrictly_10 = _init_checkStrictly(this, false);
            get checkStrictly() {
                return this.#___private_checkStrictly_10;
            }
            set checkStrictly(_v) {
                this.#___private_checkStrictly_10 = _v;
            }
            #___private_showIcons_11 = _init_showIcons(this, false);
            get showIcons() {
                return this.#___private_showIcons_11;
            }
            set showIcons(_v) {
                this.#___private_showIcons_11 = _v;
            }
            #___private_emptyText_12 = _init_emptyText(this, 'No items');
            get emptyText() {
                return this.#___private_emptyText_12;
            }
            set emptyText(_v) {
                this.#___private_emptyText_12 = _v;
            }
            #___private_accessibleName_13 = _init_accessibleName(this, '');
            get accessibleName() {
                return this.#___private_accessibleName_13;
            }
            set accessibleName(_v) {
                this.#___private_accessibleName_13 = _v;
            }
            #___private_searchQuery_14 = _init_searchQuery(this, '');
            get searchQuery() {
                return this.#___private_searchQuery_14;
            }
            set searchQuery(_v) {
                this.#___private_searchQuery_14 = _v;
            }
            #___private_filterFn_15 = _init_filterFn(this, undefined);
            get filterFn() {
                return this.#___private_filterFn_15;
            }
            set filterFn(_v) {
                this.#___private_filterFn_15 = _v;
            }
            #___private_loadChildren_16 = _init_loadChildren(this, undefined);
            get loadChildren() {
                return this.#___private_loadChildren_16;
            }
            set loadChildren(_v) {
                this.#___private_loadChildren_16 = _v;
            }
            #___private_showLines_17 = _init_showLines(this, false);
            get showLines() {
                return this.#___private_showLines_17;
            }
            set showLines(_v) {
                this.#___private_showLines_17 = _v;
            }
            #___private_expandOnClick_18 = _init_expandOnClick(this, false);
            get expandOnClick() {
                return this.#___private_expandOnClick_18;
            }
            set expandOnClick(_v) {
                this.#___private_expandOnClick_18 = _v;
            }
            #___private_draggableNodes_19 = _init_draggableNodes(this, false);
            get draggableNodes() {
                return this.#___private_draggableNodes_19;
            }
            set draggableNodes(_v) {
                this.#___private_draggableNodes_19 = _v;
            }
            #___private_virtualized_20 = _init_virtualized(this, false);
            get virtualized() {
                return this.#___private_virtualized_20;
            }
            set virtualized(_v) {
                this.#___private_virtualized_20 = _v;
            }
            #___private__activeId_21 = _init__activeId(this, '');
            get _activeId() {
                return this.#___private__activeId_21;
            }
            set _activeId(_v) {
                this.#___private__activeId_21 = _v;
            }
            #___private__loadingIds_22 = _init__loadingIds(this, new Set());
            get _loadingIds() {
                return this.#___private__loadingIds_22;
            }
            set _loadingIds(_v) {
                this.#___private__loadingIds_22 = _v;
            }
            #___private__loadedChildren_23 = _init__loadedChildren(this, new Map());
            get _loadedChildren() {
                return this.#___private__loadedChildren_23;
            }
            set _loadedChildren(_v) {
                this.#___private__loadedChildren_23 = _v;
            }
            #___private__draggedId_24 = _init__draggedId(this, '');
            get _draggedId() {
                return this.#___private__draggedId_24;
            }
            set _draggedId(_v) {
                this.#___private__draggedId_24 = _v;
            }
            #___private__dropTargetId_25 = _init__dropTargetId(this, '');
            get _dropTargetId() {
                return this.#___private__dropTargetId_25;
            }
            set _dropTargetId(_v) {
                this.#___private__dropTargetId_25 = _v;
            }
            #___private__dropPosition_26 = _init__dropPosition(this, null);
            get _dropPosition() {
                return this.#___private__dropPosition_26;
            }
            set _dropPosition(_v) {
                this.#___private__dropPosition_26 = _v;
            }
            _didDefaultExpand = false;
            _nodeMap = new Map();
            _parentMap = new Map();
            _typeaheadBuffer = '';
            _typeaheadTimeout = 0;
            _loadGeneration = 0;
            _cancelledLoads = new Set();
            disconnectedCallback() {
                super.disconnectedCallback();
                window.clearTimeout(this._typeaheadTimeout);
            }
            willUpdate(changed) {
                super.willUpdate(changed);
                if (changed.has('nodes')) {
                    this._loadGeneration += 1;
                    this._loadedChildren = new Map();
                    this._loadingIds = new Set();
                    this._cancelledLoads.clear();
                    this._indexNodes();
                    if (this.defaultExpandAll && !this._didDefaultExpand && this.nodes.length > 0) {
                        this._didDefaultExpand = true;
                        const allBranches = [];
                        for (const node of this._nodeMap.values()){
                            if (this._nodeHasChildren(node)) {
                                if (this.loadChildren && node.hasChildren && !node.children?.length && !this._loadedChildren.has(node.id)) {
                                    this._toggleExpand(node);
                                } else {
                                    allBranches.push(node.id);
                                }
                            }
                        }
                        this.expandedIds = allBranches;
                    }
                }
            }
            _indexNodes() {
                this._nodeMap.clear();
                this._parentMap.clear();
                const visited = new Set();
                const visit = (list, parentId)=>{
                    for (const node of list){
                        if (visited.has(node.id)) continue;
                        visited.add(node.id);
                        this._nodeMap.set(node.id, node);
                        this._parentMap.set(node.id, parentId);
                        const children = this._getChildren(node);
                        if (children?.length) {
                            visit(children, node.id);
                        }
                    }
                };
                visit(this.nodes, null);
            }
            _getChildren(node) {
                if (node.children?.length) return node.children;
                return this._loadedChildren.get(node.id);
            }
            _nodeHasChildren(node) {
                const children = this._getChildren(node);
                return Boolean(node.hasChildren || children && children.length > 0);
            }
            _filterNodes(list, query, visited) {
                const lowerQuery = query.toLowerCase();
                const autoExpanded = new Set();
                const result = [];
                for (const node of list){
                    if (visited.has(node.id)) continue;
                    visited.add(node.id);
                    const matches = this.filterFn ? this.filterFn(node, query) : node.label.toLowerCase().includes(lowerQuery);
                    let filteredChildren = [];
                    const children = this._getChildren(node);
                    if (children?.length) {
                        const childResult = this._filterNodes(children, query, visited);
                        filteredChildren = childResult.nodes;
                        for (const id of childResult.autoExpanded){
                            autoExpanded.add(id);
                        }
                    }
                    if (matches || filteredChildren.length > 0) {
                        if (filteredChildren.length > 0) {
                            autoExpanded.add(node.id);
                        }
                        result.push({
                            ...node,
                            children: filteredChildren.length > 0 ? filteredChildren : undefined
                        });
                    }
                }
                return {
                    nodes: result,
                    autoExpanded
                };
            }
            _flattenVisible() {
                const query = this.searchQuery.trim();
                const expandedSet = new Set(this.expandedIds);
                let sourceNodes = this.nodes;
                if (query) {
                    const filtered = this._filterNodes(this.nodes, query, new Set());
                    sourceNodes = filtered.nodes;
                    for (const id of filtered.autoExpanded){
                        expandedSet.add(id);
                    }
                }
                const visited = new Set();
                const rows = [];
                const visit = (list, level, parentId, ancestorLast)=>{
                    const setSize = list.length;
                    list.forEach((node, index)=>{
                        if (visited.has(node.id)) return;
                        visited.add(node.id);
                        const hasChildren = this._nodeHasChildren(node);
                        const expanded = hasChildren && expandedSet.has(node.id);
                        const isLast = index === setSize - 1;
                        const isLastInColumn = level > 1 ? [
                            ...ancestorLast,
                            isLast
                        ] : [];
                        rows.push({
                            node,
                            level,
                            parentId,
                            hasChildren,
                            expanded,
                            setSize,
                            posInSet: index + 1,
                            isLastInColumn
                        });
                        const children = this._getChildren(node);
                        if (expanded && children?.length) {
                            visit(children, level + 1, node.id, isLastInColumn);
                        }
                    });
                };
                visit(sourceNodes, 1, null, []);
                return rows;
            }
            _getDescendantIds(node) {
                const ids = [];
                const visited = new Set([
                    node.id
                ]);
                const visit = (children)=>{
                    if (!children) return;
                    for (const child of children){
                        if (visited.has(child.id)) continue;
                        visited.add(child.id);
                        if (!child.disabled) {
                            ids.push(child.id);
                        }
                        visit(this._getChildren(child));
                    }
                };
                visit(this._getChildren(node));
                return ids;
            }
            _computeCheckSets() {
                const explicitChecked = new Set(this.checkedIds);
                const checked = new Set(this.checkedIds);
                const halfChecked = new Set();
                if (this.checkStrictly) {
                    return {
                        checked,
                        halfChecked
                    };
                }
                const visited = new Set();
                const compute = (node)=>{
                    if (visited.has(node.id)) {
                        return checked.has(node.id) ? 'all' : 'none';
                    }
                    visited.add(node.id);
                    const children = this._getChildren(node)?.filter((c)=>!c.disabled) ?? [];
                    if (children.length === 0) {
                        return checked.has(node.id) ? 'all' : 'none';
                    }
                    let allCount = 0;
                    let someCount = 0;
                    for (const child of children){
                        const status = compute(child);
                        if (status === 'all') allCount += 1;
                        if (status === 'some') someCount += 1;
                    }
                    if (allCount === children.length) {
                        checked.add(node.id);
                        return 'all';
                    }
                    if (allCount > 0 || someCount > 0) {
                        checked.delete(node.id);
                        halfChecked.add(node.id);
                        return 'some';
                    }
                    if (explicitChecked.has(node.id)) {
                        checked.add(node.id);
                        return 'all';
                    }
                    checked.delete(node.id);
                    return 'none';
                };
                for (const root of this.nodes){
                    compute(root);
                }
                return {
                    checked,
                    halfChecked
                };
            }
            _toggleExpand(node) {
                if (node.disabled || !this._nodeHasChildren(node)) return;
                const exists = this.expandedIds.includes(node.id);
                // Lazy-load children on first expand when `loadChildren` is provided.
                if (!exists && this.loadChildren && node.hasChildren && !node.children?.length && !this._loadedChildren.has(node.id) && !this._loadingIds.has(node.id)) {
                    this._cancelledLoads.delete(node.id);
                    const nextLoading = new Set(this._loadingIds);
                    nextLoading.add(node.id);
                    this._loadingIds = nextLoading;
                    const loader = this.loadChildren;
                    const generation = this._loadGeneration;
                    Promise.resolve().then(()=>loader(node)).then((children)=>{
                        if (generation !== this._loadGeneration) return;
                        const nextMap = new Map(this._loadedChildren);
                        nextMap.set(node.id, children);
                        this._loadedChildren = nextMap;
                        this._indexNodes();
                        if (!this._cancelledLoads.has(node.id) && !this.expandedIds.includes(node.id)) {
                            const nextExpanded = [
                                ...this.expandedIds,
                                node.id
                            ];
                            this.expandedIds = nextExpanded;
                            this.dispatchEvent(new CustomEvent('vi-tree-expand-change', {
                                detail: {
                                    expandedIds: nextExpanded,
                                    nodeId: node.id,
                                    expanded: true,
                                    data: node.data
                                },
                                bubbles: true,
                                composed: true
                            }));
                        }
                    }).catch((error)=>{
                        if (generation !== this._loadGeneration) return;
                        this.dispatchEvent(new CustomEvent('vi-tree-load-error', {
                            detail: {
                                nodeId: node.id,
                                error,
                                data: node.data
                            },
                            bubbles: true,
                            composed: true
                        }));
                    }).finally(()=>{
                        if (generation !== this._loadGeneration) return;
                        this._cancelledLoads.delete(node.id);
                        const done = new Set(this._loadingIds);
                        done.delete(node.id);
                        this._loadingIds = done;
                    });
                    return;
                }
                if (exists && this._loadingIds.has(node.id)) {
                    this._cancelledLoads.add(node.id);
                }
                const nextExpanded = exists ? this.expandedIds.filter((id)=>id !== node.id) : [
                    ...this.expandedIds,
                    node.id
                ];
                this.expandedIds = nextExpanded;
                this.dispatchEvent(new CustomEvent('vi-tree-expand-change', {
                    detail: {
                        expandedIds: nextExpanded,
                        nodeId: node.id,
                        expanded: !exists,
                        data: node.data
                    },
                    bubbles: true,
                    composed: true
                }));
            }
            _toggleSelect(node) {
                if (!this.selectable || node.disabled || node.selectable === false) return;
                this._activeId = node.id;
                let isSelected;
                let nextSelectedIds;
                if (this.multiple) {
                    const exists = this.selectedIds.includes(node.id);
                    isSelected = !exists;
                    nextSelectedIds = exists ? this.selectedIds.filter((id)=>id !== node.id) : [
                        ...this.selectedIds,
                        node.id
                    ];
                    this.selectedIds = nextSelectedIds;
                    this.selectedId = node.id;
                } else {
                    if (this.selectedId === node.id) return;
                    isSelected = true;
                    nextSelectedIds = [
                        node.id
                    ];
                    this.selectedId = node.id;
                    this.selectedIds = nextSelectedIds;
                }
                this.dispatchEvent(new CustomEvent('vi-tree-selection-change', {
                    detail: {
                        selectedIds: nextSelectedIds,
                        selectedId: node.id,
                        selected: isSelected,
                        data: node.data,
                        mode: this.multiple ? 'multiple' : 'single'
                    },
                    bubbles: true,
                    composed: true
                }));
            }
            _toggleCheck(node) {
                if (!this.checkable || node.disabled || node.checkable === false) return;
                const current = this._computeCheckSets().checked;
                const nextChecked = !current.has(node.id);
                const nextSet = new Set(this.checkedIds);
                if (nextChecked) {
                    nextSet.add(node.id);
                    if (!this.checkStrictly) {
                        for (const id of this._getDescendantIds(node)){
                            nextSet.add(id);
                        }
                    }
                } else {
                    nextSet.delete(node.id);
                    if (!this.checkStrictly) {
                        for (const id of this._getDescendantIds(node)){
                            nextSet.delete(id);
                        }
                    }
                }
                this.checkedIds = Array.from(nextSet);
                const { checked, halfChecked } = this._computeCheckSets();
                this.checkedIds = Array.from(checked);
                this.dispatchEvent(new CustomEvent('vi-tree-check-change', {
                    detail: {
                        checkedIds: this.checkedIds,
                        halfCheckedIds: Array.from(halfChecked),
                        nodeId: node.id,
                        checked: nextChecked,
                        data: node.data
                    },
                    bubbles: true,
                    composed: true
                }));
            }
            _focusRow(id) {
                this._activeId = id;
                requestAnimationFrame(()=>{
                    const target = this.shadowRoot?.querySelector(`[data-node-id="${CSS.escape(id)}"]`);
                    target?.scrollIntoView?.({
                        block: 'nearest'
                    });
                    target?.focus();
                });
            }
            _handleKeyDown = (e)=>{
                const rows = this._flattenVisible().filter((r)=>!r.node.disabled);
                if (!rows.length) return;
                const currentEl = e.target?.closest('[data-node-id]');
                const currentId = currentEl?.getAttribute('data-node-id') ?? this._activeId;
                const currentIndex = rows.findIndex((r)=>r.node.id === currentId);
                const current = currentIndex >= 0 ? rows[currentIndex] : rows[0];
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    const next = rows[Math.min(rows.length - 1, Math.max(0, currentIndex) + 1)];
                    if (next) this._focusRow(next.node.id);
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    const prev = rows[Math.max(0, (currentIndex >= 0 ? currentIndex : 1) - 1)];
                    if (prev) this._focusRow(prev.node.id);
                } else if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    if (current.hasChildren && !current.expanded) {
                        this._toggleExpand(current.node);
                    } else if (current.expanded && currentIndex < rows.length - 1) {
                        this._focusRow(rows[currentIndex + 1].node.id);
                    }
                } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    if (current.hasChildren && current.expanded) {
                        this._toggleExpand(current.node);
                    } else if (current.parentId) {
                        this._focusRow(current.parentId);
                    }
                } else if (e.key === 'Home') {
                    e.preventDefault();
                    this._focusRow(rows[0].node.id);
                } else if (e.key === 'End') {
                    e.preventDefault();
                    this._focusRow(rows[rows.length - 1].node.id);
                } else if (e.key === '*') {
                    e.preventDefault();
                    const siblings = rows.filter((r)=>r.parentId === current.parentId && r.hasChildren && !r.expanded);
                    for (const sibling of siblings){
                        this._toggleExpand(sibling.node);
                    }
                } else if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (this.checkable && current.node.checkable !== false && e.key === ' ') {
                        this._toggleCheck(current.node);
                    } else if (this.selectable) {
                        this._toggleSelect(current.node);
                    } else if (current.hasChildren) {
                        this._toggleExpand(current.node);
                    }
                } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
                    this._handleTypeahead(e.key, rows, currentIndex);
                }
            };
            _handleTypeahead(key, rows, currentIndex) {
                this._typeaheadBuffer += key.toLowerCase();
                window.clearTimeout(this._typeaheadTimeout);
                this._typeaheadTimeout = window.setTimeout(()=>{
                    this._typeaheadBuffer = '';
                }, 500);
                const search = this._typeaheadBuffer.length > 1 && this._typeaheadBuffer.split('').every((ch)=>ch === this._typeaheadBuffer[0]) ? this._typeaheadBuffer[0] : this._typeaheadBuffer;
                const startIndex = currentIndex >= 0 ? currentIndex + 1 : 0;
                for(let i = 0; i < rows.length; i++){
                    const candidate = rows[(startIndex + i) % rows.length];
                    if (candidate.node.label.toLowerCase().startsWith(search)) {
                        this._focusRow(candidate.node.id);
                        break;
                    }
                }
            }
            _renderLabel(label) {
                const query = this.searchQuery.trim();
                if (!query) return label;
                const lowerLabel = label.toLowerCase();
                const lowerQuery = query.toLowerCase();
                const parts = [];
                let cursor = 0;
                while(cursor < label.length){
                    const index = lowerLabel.indexOf(lowerQuery, cursor);
                    if (index === -1) {
                        parts.push(label.slice(cursor));
                        break;
                    }
                    if (index > cursor) {
                        parts.push(label.slice(cursor, index));
                    }
                    parts.push(b`<mark class="vi-tree-node__highlight"
          >${label.slice(index, index + query.length)}</mark
        >`);
                    cursor = index + query.length;
                }
                return b`${parts}`;
            }
            _renderSwitcherIcon() {
                return b`
      <svg
        width="12"
        height="12"
        viewBox="0 0 12 12"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M4.5 2.5L8 6L4.5 9.5"></path>
      </svg>
    `;
            }
            _handleDragStart = (e, node)=>{
                if (!this.draggableNodes || node.disabled) {
                    e.preventDefault();
                    return;
                }
                this._draggedId = node.id;
                e.dataTransfer?.setData('text/plain', node.id);
                if (e.dataTransfer) {
                    e.dataTransfer.effectAllowed = 'move';
                }
            };
            _handleDragOver = (e, node)=>{
                if (!this.draggableNodes || !this._draggedId || this._draggedId === node.id || node.disabled) {
                    return;
                }
                const draggedNode = this._nodeMap.get(this._draggedId);
                if (draggedNode && this._getDescendantIds(draggedNode).includes(node.id)) {
                    return;
                }
                e.preventDefault();
                if (e.dataTransfer) {
                    e.dataTransfer.dropEffect = 'move';
                }
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.5;
                const position = ratio < 0.25 ? 'before' : ratio > 0.75 ? 'after' : 'inside';
                if (this._dropTargetId !== node.id || this._dropPosition !== position) {
                    this._dropTargetId = node.id;
                    this._dropPosition = position;
                }
            };
            _handleDrop = (e, target)=>{
                e.preventDefault();
                const draggedId = this._draggedId;
                const position = this._dropPosition ?? 'inside';
                this._resetDragState();
                if (!this.draggableNodes || !draggedId || draggedId === target.id || target.disabled) {
                    return;
                }
                const draggedNode = this._nodeMap.get(draggedId);
                if (draggedNode && this._getDescendantIds(draggedNode).includes(target.id)) {
                    return;
                }
                this.dispatchEvent(new CustomEvent('vi-tree-drop', {
                    detail: {
                        draggedId,
                        targetId: target.id,
                        position,
                        draggedData: draggedNode?.data,
                        targetData: target.data
                    },
                    bubbles: true,
                    composed: true
                }));
            };
            _resetDragState = ()=>{
                this._draggedId = '';
                this._dropTargetId = '';
                this._dropPosition = null;
            };
            _renderRow(row, checked, halfChecked, activeId) {
                const { node, level, hasChildren, expanded, setSize, posInSet } = row;
                const isSelected = this.multiple ? this.selectedIds.includes(node.id) : this.selectedId === node.id;
                const isChecked = checked.has(node.id);
                const isIndeterminate = halfChecked.has(node.id);
                const isFocusable = !node.disabled && node.id === activeId;
                const isLoading = this._loadingIds.has(node.id);
                return b`
      <div
        class=${e({
                    'vi-tree-node': true,
                    'vi-tree-node--selected': this.selectable && isSelected,
                    'vi-tree-node--disabled': Boolean(node.disabled),
                    'vi-tree-node--dragging': this._draggedId === node.id,
                    'vi-tree-node--drop-before': this._dropTargetId === node.id && this._dropPosition === 'before',
                    'vi-tree-node--drop-inside': this._dropTargetId === node.id && this._dropPosition === 'inside',
                    'vi-tree-node--drop-after': this._dropTargetId === node.id && this._dropPosition === 'after'
                })}
        part="node"
        role="treeitem"
        data-node-id=${node.id}
        draggable=${this.draggableNodes && !node.disabled ? 'true' : A}
        tabindex=${isFocusable ? '0' : '-1'}
        @dragstart=${(e)=>this._handleDragStart(e, node)}
        @dragover=${(e)=>this._handleDragOver(e, node)}
        @drop=${(e)=>this._handleDrop(e, node)}
        @dragend=${this._resetDragState}
        aria-level=${String(level)}
        aria-setsize=${String(setSize)}
        aria-posinset=${String(posInSet)}
        aria-expanded=${hasChildren ? String(expanded) : A}
        aria-selected=${this.selectable ? String(isSelected) : A}
        aria-checked=${this.checkable ? isIndeterminate ? 'mixed' : String(isChecked) : A}
        aria-disabled=${node.disabled ? 'true' : A}
        @click=${()=>{
                    if (node.disabled) return;
                    this._activeId = node.id;
                    if (this.checkable && node.checkable !== false) {
                        return;
                    }
                    if (this.selectable) {
                        this._toggleSelect(node);
                    }
                    if ((this.expandOnClick || !this.selectable) && hasChildren) {
                        this._toggleExpand(node);
                    }
                }}
      >
        <span
          class="vi-tree-node__indent"
          style=${o({
                    width: `${(level - 1) * 18}px`
                })}
          aria-hidden="true"
        >
          ${this.showLines && level > 1 ? row.isLastInColumn.map((colIsLast, i)=>b`
                  <span
                    class=${e({
                        'vi-tree-node__line': true,
                        'vi-tree-node__line--current': i === level - 2,
                        'vi-tree-node__line--last': colIsLast
                    })}
                  ></span>
                `) : A}
        </span>
        <span
          class=${e({
                    'vi-tree-node__switcher': true,
                    'vi-tree-node__switcher--expanded': expanded && !isLoading,
                    'vi-tree-node__switcher--leaf': !hasChildren
                })}
          aria-hidden="true"
          @click=${(e)=>{
                    e.stopPropagation();
                    if (node.disabled || isLoading) return;
                    this._toggleExpand(node);
                }}
        >
          ${isLoading ? b`<vi-spin size="sm"></vi-spin>` : this._renderSwitcherIcon()}
        </span>
        ${this.checkable && node.checkable !== false ? b`
              <vi-checkbox
                class="vi-tree-node__checkbox"
                size="sm"
                tabindex="-1"
                .checked=${isChecked}
                .indeterminate=${isIndeterminate}
                ?disabled=${Boolean(node.disabled)}
                @click=${(e)=>e.stopPropagation()}
                @vi-checkbox-change=${()=>this._toggleCheck(node)}
              >
                ${this.showIcons && node.icon ? b`
                      <span class="vi-tree-node__icon" aria-hidden="true">
                        <vi-icon
                          name=${node.icon}
                          style="--vi-icon-size: 14px"
                        ></vi-icon>
                      </span>
                    ` : A}
                <span class="vi-tree-node__label"
                  >${this._renderLabel(node.label)}</span
                >
              </vi-checkbox>
            ` : b`
              ${this.showIcons && node.icon ? b`
                    <span class="vi-tree-node__icon" aria-hidden="true">
                      <vi-icon
                        name=${node.icon}
                        style="--vi-icon-size: 14px"
                      ></vi-icon>
                    </span>
                  ` : A}
              <span class="vi-tree-node__label"
                >${this._renderLabel(node.label)}</span
              >
            `}
      </div>
    `;
            }
            render() {
                const rows = this._flattenVisible();
                if (!rows.length) {
                    return b`
        <div
          class="vi-tree"
          role="tree"
          part="tree"
          aria-label=${this.accessibleName || this.getAttribute('aria-label') || A}
          aria-labelledby=${this.getAttribute('aria-labelledby') || A}
        >
          <div class="vi-tree__empty">${this.emptyText}</div>
        </div>
      `;
                }
                const { checked, halfChecked } = this._computeCheckSets();
                const firstEnabled = rows.find((r)=>!r.node.disabled)?.node.id ?? '';
                const activeId = rows.some((r)=>r.node.id === this._activeId && !r.node.disabled) ? this._activeId : firstEnabled;
                return b`
      <div
        class=${e({
                    'vi-tree': true,
                    'vi-tree--lines': this.showLines
                })}
        role="tree"
        part="tree"
        aria-label=${this.accessibleName || this.getAttribute('aria-label') || A}
        aria-labelledby=${this.getAttribute('aria-labelledby') || A}
        aria-multiselectable=${this.multiple ? 'true' : A}
        @keydown=${this._handleKeyDown}
        @dragleave=${(e)=>{
                    const current = e.currentTarget;
                    if (!current.contains(e.relatedTarget)) {
                        this._dropTargetId = '';
                        this._dropPosition = null;
                    }
                }}
      >
        ${this.virtualized ? virtualize({
                    scroller: true,
                    items: rows,
                    renderItem: (row)=>this._renderRow(row, checked, halfChecked, activeId)
                }) : rows.map((row)=>this._renderRow(row, checked, halfChecked, activeId))}
      </div>
    `;
            }
        }
    }
}();

const MEDDRA_NODES = [
    {
        id: 'soc-1',
        label: 'Nervous system disorders (SOC)',
        children: [
            {
                id: 'hlt-1',
                label: 'Headaches (HLT)',
                children: [
                    {
                        id: 'pt-1',
                        label: 'Migraine (PT)'
                    },
                    {
                        id: 'pt-2',
                        label: 'Tension headache (PT)'
                    }
                ]
            },
            {
                id: 'hlt-2',
                label: 'Dizziness (HLT)',
                children: [
                    {
                        id: 'pt-3',
                        label: 'Vertigo (PT)'
                    }
                ]
            }
        ]
    },
    {
        id: 'soc-2',
        label: 'Gastrointestinal disorders (SOC)',
        children: [
            {
                id: 'pt-4',
                label: 'Nausea (PT)'
            },
            {
                id: 'pt-5',
                label: 'Vomiting (PT)',
                disabled: true
            }
        ]
    }
];
const meta = {
    title: 'Components/Tree',
    tags: [
        'autodocs'
    ],
    parameters: {
        docs: {
            description: {
                component: 'Hierarchical tree view (`<vi-tree>`) supporting expand/collapse, single & multiple selection, cascading checkboxes with indeterminate state, and WAI-ARIA TreeView keyboard navigation.'
            }
        }
    }
};
const Default = {
    render: ()=>b`
    <div style="width: 420px; max-width: 100%; border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;">
      <vi-tree
        accessible-name="MedDRA hierarchy"
        default-expand-all
        .nodes=${MEDDRA_NODES}
      ></vi-tree>
    </div>
  `
};
const CheckableCascading = {
    render: ()=>b`
    <div style="width: 420px; max-width: 100%; display: grid; gap: 8px;">
      <div id="tree-check-output" style="font-size: 13px; color: var(--vi-text-secondary);">
        Toggle checkboxes to test cascading parent/child selection.
      </div>
      <div style="border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;">
        <vi-tree
          accessible-name="Checkable MedDRA hierarchy"
          default-expand-all
          checkable
          .nodes=${MEDDRA_NODES}
          .checkedIds=${[
            'pt-1'
        ]}
          @vi-tree-check-change=${(e)=>{
            const out = document.getElementById('tree-check-output');
            if (out) {
                out.textContent = `checked=[${e.detail.checkedIds.join(', ')}] | half=[${e.detail.halfCheckedIds.join(', ')}]`;
            }
        }}
        ></vi-tree>
      </div>
    </div>
  `
};
const MultipleSelection = {
    render: ()=>b`
    <div style="width: 420px; max-width: 100%; border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;">
      <vi-tree
        accessible-name="Multi-select tree"
        default-expand-all
        multiple
        .nodes=${MEDDRA_NODES}
        .selectedIds=${[
            'pt-1',
            'pt-4'
        ]}
      ></vi-tree>
    </div>
  `
};
const SearchFiltering = {
    render: ()=>b`
    <div style="width: 420px; max-width: 100%; display: grid; gap: 8px;">
      <vi-input
        placeholder="Search nodes (e.g. migraine, vertigo)..."
        clearable
        @vi-input-input=${(e)=>{
            const tree = document.getElementById('search-tree');
            if (tree) tree.searchQuery = e.detail.value;
        }}
        @vi-input-clear=${()=>{
            const tree = document.getElementById('search-tree');
            if (tree) tree.searchQuery = '';
        }}
      ></vi-input>
      <div style="border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;">
        <vi-tree
          id="search-tree"
          accessible-name="Searchable MedDRA hierarchy"
          .nodes=${MEDDRA_NODES}
        ></vi-tree>
      </div>
    </div>
  `
};
const WithLines = {
    render: ()=>b`
    <div style="width: 420px; max-width: 100%; border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;">
      <vi-tree
        accessible-name="MedDRA hierarchy with connector lines"
        default-expand-all
        show-lines
        .nodes=${MEDDRA_NODES}
      ></vi-tree>
    </div>
  `
};
const LazyLoading = {
    render: ()=>{
        const lazyNodes = [
            {
                id: 'study-1',
                label: 'Study 001 — Oncology',
                hasChildren: true
            },
            {
                id: 'study-2',
                label: 'Study 002 — Cardiology',
                hasChildren: true
            }
        ];
        const loadChildren = (node)=>new Promise((resolve)=>{
                setTimeout(()=>{
                    resolve([
                        {
                            id: `${node.id}-site-a`,
                            label: `${node.label.split(' ')[0]} Site A`
                        },
                        {
                            id: `${node.id}-site-b`,
                            label: `${node.label.split(' ')[0]} Site B`
                        }
                    ]);
                }, 700);
            });
        return b`
      <div style="width: 420px; max-width: 100%; border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;">
        <vi-tree
          accessible-name="Lazy loading study tree"
          .nodes=${lazyNodes}
          .loadChildren=${loadChildren}
        ></vi-tree>
      </div>
    `;
    }
};
const Virtualized = {
    render: ()=>{
        const manyNodes = Array.from({
            length: 200
        }, (_, i)=>({
                id: `soc-${i + 1}`,
                label: `System Organ Class ${i + 1}`,
                children: [
                    {
                        id: `pt-${i + 1}-1`,
                        label: `Preferred Term ${i + 1}.1`
                    },
                    {
                        id: `pt-${i + 1}-2`,
                        label: `Preferred Term ${i + 1}.2`
                    }
                ]
            }));
        return b`
      <div style="width: 420px; max-width: 100%; height: 320px; border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: auto;">
        <vi-tree
          accessible-name="Virtualized tree (600 nodes)"
          virtualized
          default-expand-all
          .nodes=${manyNodes}
        ></vi-tree>
      </div>
    `;
    }
};
const Draggable = {
    render: ()=>{
        const cloneNodes = (list)=>list.map((n)=>({
                    ...n,
                    children: n.children ? cloneNodes(n.children) : undefined
                }));
        let currentNodes = cloneNodes(MEDDRA_NODES);
        const removeNode = (list, id)=>{
            let removed = null;
            const next = [];
            for (const n of list){
                if (n.id === id) {
                    removed = n;
                    continue;
                }
                if (n.children) {
                    const res = removeNode(n.children, id);
                    if (res.removed) removed = res.removed;
                    next.push({
                        ...n,
                        children: res.nodes
                    });
                } else {
                    next.push(n);
                }
            }
            return {
                removed,
                nodes: next
            };
        };
        const insertNode = (list, targetId, node, position)=>{
            const next = [];
            for (const n of list){
                if (n.id === targetId) {
                    if (position === 'before') {
                        next.push(node, n);
                    } else if (position === 'after') {
                        next.push(n, node);
                    } else {
                        next.push({
                            ...n,
                            children: [
                                ...n.children ?? [],
                                node
                            ]
                        });
                    }
                    continue;
                }
                next.push(n.children ? {
                    ...n,
                    children: insertNode(n.children, targetId, node, position)
                } : n);
            }
            return next;
        };
        return b`
      <div style="width: 420px; max-width: 100%; display: grid; gap: 8px;">
        <div id="tree-drop-output" style="font-size: 13px; color: var(--vi-text-secondary);">
          Drag any node onto another node (top=before, middle=inside, bottom=after).
        </div>
        <div style="border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;">
          <vi-tree
            id="draggable-tree"
            accessible-name="Draggable MedDRA hierarchy"
            default-expand-all
            draggable-nodes
            .nodes=${currentNodes}
            @vi-tree-drop=${(e)=>{
            const { draggedId, targetId, position } = e.detail;
            const { removed, nodes: without } = removeNode(currentNodes, draggedId);
            if (removed) {
                currentNodes = insertNode(without, targetId, removed, position);
                const tree = document.getElementById('draggable-tree');
                if (tree) tree.nodes = currentNodes;
            }
            const out = document.getElementById('tree-drop-output');
            if (out) {
                out.textContent = `drop: ${draggedId} → ${position} ${targetId}`;
            }
        }}
          ></vi-tree>
        </div>
      </div>
    `;
    }
};
Default.parameters = {
    ...Default.parameters,
    docs: {
        ...Default.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"width: 420px; max-width: 100%; border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;\">\n      <vi-tree\n        accessible-name=\"MedDRA hierarchy\"\n        default-expand-all\n        .nodes=${MEDDRA_NODES}\n      ></vi-tree>\n    </div>\n  `\n}",
            ...Default.parameters?.docs?.source
        }
    }
};
CheckableCascading.parameters = {
    ...CheckableCascading.parameters,
    docs: {
        ...CheckableCascading.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"width: 420px; max-width: 100%; display: grid; gap: 8px;\">\n      <div id=\"tree-check-output\" style=\"font-size: 13px; color: var(--vi-text-secondary);\">\n        Toggle checkboxes to test cascading parent/child selection.\n      </div>\n      <div style=\"border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;\">\n        <vi-tree\n          accessible-name=\"Checkable MedDRA hierarchy\"\n          default-expand-all\n          checkable\n          .nodes=${MEDDRA_NODES}\n          .checkedIds=${['pt-1']}\n          @vi-tree-check-change=${(e: CustomEvent<{\n    checkedIds: string[];\n    halfCheckedIds: string[];\n  }>) => {\n    const out = document.getElementById('tree-check-output');\n    if (out) {\n      out.textContent = `checked=[${e.detail.checkedIds.join(', ')}] | half=[${e.detail.halfCheckedIds.join(', ')}]`;\n    }\n  }}\n        ></vi-tree>\n      </div>\n    </div>\n  `\n}",
            ...CheckableCascading.parameters?.docs?.source
        }
    }
};
MultipleSelection.parameters = {
    ...MultipleSelection.parameters,
    docs: {
        ...MultipleSelection.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"width: 420px; max-width: 100%; border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;\">\n      <vi-tree\n        accessible-name=\"Multi-select tree\"\n        default-expand-all\n        multiple\n        .nodes=${MEDDRA_NODES}\n        .selectedIds=${['pt-1', 'pt-4']}\n      ></vi-tree>\n    </div>\n  `\n}",
            ...MultipleSelection.parameters?.docs?.source
        }
    }
};
SearchFiltering.parameters = {
    ...SearchFiltering.parameters,
    docs: {
        ...SearchFiltering.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"width: 420px; max-width: 100%; display: grid; gap: 8px;\">\n      <vi-input\n        placeholder=\"Search nodes (e.g. migraine, vertigo)...\"\n        clearable\n        @vi-input-input=${(e: CustomEvent<{\n    value: string;\n  }>) => {\n    const tree = document.getElementById('search-tree') as (HTMLElement & {\n      searchQuery: string;\n    }) | null;\n    if (tree) tree.searchQuery = e.detail.value;\n  }}\n        @vi-input-clear=${() => {\n    const tree = document.getElementById('search-tree') as (HTMLElement & {\n      searchQuery: string;\n    }) | null;\n    if (tree) tree.searchQuery = '';\n  }}\n      ></vi-input>\n      <div style=\"border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;\">\n        <vi-tree\n          id=\"search-tree\"\n          accessible-name=\"Searchable MedDRA hierarchy\"\n          .nodes=${MEDDRA_NODES}\n        ></vi-tree>\n      </div>\n    </div>\n  `\n}",
            ...SearchFiltering.parameters?.docs?.source
        }
    }
};
WithLines.parameters = {
    ...WithLines.parameters,
    docs: {
        ...WithLines.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"width: 420px; max-width: 100%; border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;\">\n      <vi-tree\n        accessible-name=\"MedDRA hierarchy with connector lines\"\n        default-expand-all\n        show-lines\n        .nodes=${MEDDRA_NODES}\n      ></vi-tree>\n    </div>\n  `\n}",
            ...WithLines.parameters?.docs?.source
        }
    }
};
LazyLoading.parameters = {
    ...LazyLoading.parameters,
    docs: {
        ...LazyLoading.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => {\n    const lazyNodes: ViTreeNode[] = [{\n      id: 'study-1',\n      label: 'Study 001 \u2014 Oncology',\n      hasChildren: true\n    }, {\n      id: 'study-2',\n      label: 'Study 002 \u2014 Cardiology',\n      hasChildren: true\n    }];\n    const loadChildren = (node: ViTreeNode): Promise<ViTreeNode[]> => new Promise(resolve => {\n      setTimeout(() => {\n        resolve([{\n          id: `${node.id}-site-a`,\n          label: `${node.label.split(' ')[0]} Site A`\n        }, {\n          id: `${node.id}-site-b`,\n          label: `${node.label.split(' ')[0]} Site B`\n        }]);\n      }, 700);\n    });\n    return html`\n      <div style=\"width: 420px; max-width: 100%; border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;\">\n        <vi-tree\n          accessible-name=\"Lazy loading study tree\"\n          .nodes=${lazyNodes}\n          .loadChildren=${loadChildren}\n        ></vi-tree>\n      </div>\n    `;\n  }\n}",
            ...LazyLoading.parameters?.docs?.source
        }
    }
};
Virtualized.parameters = {
    ...Virtualized.parameters,
    docs: {
        ...Virtualized.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => {\n    const manyNodes: ViTreeNode[] = Array.from({\n      length: 200\n    }, (_, i) => ({\n      id: `soc-${i + 1}`,\n      label: `System Organ Class ${i + 1}`,\n      children: [{\n        id: `pt-${i + 1}-1`,\n        label: `Preferred Term ${i + 1}.1`\n      }, {\n        id: `pt-${i + 1}-2`,\n        label: `Preferred Term ${i + 1}.2`\n      }]\n    }));\n    return html`\n      <div style=\"width: 420px; max-width: 100%; height: 320px; border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: auto;\">\n        <vi-tree\n          accessible-name=\"Virtualized tree (600 nodes)\"\n          virtualized\n          default-expand-all\n          .nodes=${manyNodes}\n        ></vi-tree>\n      </div>\n    `;\n  }\n}",
            ...Virtualized.parameters?.docs?.source
        }
    }
};
Draggable.parameters = {
    ...Draggable.parameters,
    docs: {
        ...Draggable.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => {\n    const cloneNodes = (list: ViTreeNode[]): ViTreeNode[] => list.map(n => ({\n      ...n,\n      children: n.children ? cloneNodes(n.children) : undefined\n    }));\n    let currentNodes = cloneNodes(MEDDRA_NODES);\n    const removeNode = (list: ViTreeNode[], id: string): {\n      removed: ViTreeNode | null;\n      nodes: ViTreeNode[];\n    } => {\n      let removed: ViTreeNode | null = null;\n      const next: ViTreeNode[] = [];\n      for (const n of list) {\n        if (n.id === id) {\n          removed = n;\n          continue;\n        }\n        if (n.children) {\n          const res = removeNode(n.children, id);\n          if (res.removed) removed = res.removed;\n          next.push({\n            ...n,\n            children: res.nodes\n          });\n        } else {\n          next.push(n);\n        }\n      }\n      return {\n        removed,\n        nodes: next\n      };\n    };\n    const insertNode = (list: ViTreeNode[], targetId: string, node: ViTreeNode, position: 'before' | 'inside' | 'after'): ViTreeNode[] => {\n      const next: ViTreeNode[] = [];\n      for (const n of list) {\n        if (n.id === targetId) {\n          if (position === 'before') {\n            next.push(node, n);\n          } else if (position === 'after') {\n            next.push(n, node);\n          } else {\n            next.push({\n              ...n,\n              children: [...(n.children ?? []), node]\n            });\n          }\n          continue;\n        }\n        next.push(n.children ? {\n          ...n,\n          children: insertNode(n.children, targetId, node, position)\n        } : n);\n      }\n      return next;\n    };\n    return html`\n      <div style=\"width: 420px; max-width: 100%; display: grid; gap: 8px;\">\n        <div id=\"tree-drop-output\" style=\"font-size: 13px; color: var(--vi-text-secondary);\">\n          Drag any node onto another node (top=before, middle=inside, bottom=after).\n        </div>\n        <div style=\"border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;\">\n          <vi-tree\n            id=\"draggable-tree\"\n            accessible-name=\"Draggable MedDRA hierarchy\"\n            default-expand-all\n            draggable-nodes\n            .nodes=${currentNodes}\n            @vi-tree-drop=${(e: CustomEvent<{\n      draggedId: string;\n      targetId: string;\n      position: 'before' | 'inside' | 'after';\n    }>) => {\n      const {\n        draggedId,\n        targetId,\n        position\n      } = e.detail;\n      const {\n        removed,\n        nodes: without\n      } = removeNode(currentNodes, draggedId);\n      if (removed) {\n        currentNodes = insertNode(without, targetId, removed, position);\n        const tree = document.getElementById('draggable-tree') as (HTMLElement & {\n          nodes: ViTreeNode[];\n        }) | null;\n        if (tree) tree.nodes = currentNodes;\n      }\n      const out = document.getElementById('tree-drop-output');\n      if (out) {\n        out.textContent = `drop: ${draggedId} \u2192 ${position} ${targetId}`;\n      }\n    }}\n          ></vi-tree>\n        </div>\n      </div>\n    `;\n  }\n}",
            ...Draggable.parameters?.docs?.source
        }
    }
};
const __namedExportsOrder = ["Default","CheckableCascading","MultipleSelection","SearchFiltering","WithLines","LazyLoading","Virtualized","Draggable"];

export { CheckableCascading, Default, Draggable, LazyLoading, MultipleSelection, SearchFiltering, Virtualized, WithLines, __namedExportsOrder, meta as default };
