import { r, i, b } from './iframe-DHuBtppT.js';
import { V as ViElement, t, n } from './vi-element-Dr6dcoaR.js';
import './vi-popover-CNoSJ0ly.js';

const dropdownStyles = "@charset \"UTF-8\";@layer reset,components,utilities;.vi-dropdown-popover{--vi-popover-bg: transparent;--vi-popover-border-color: transparent;--vi-popover-shadow: none;--vi-popover-padding: 0}:host{display:inline-block}";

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
var _dec, _initClass, _ViElement, _dec1, _dec2, _dec3, _dec4, _init_placement, _init_trigger, _init_open, _init_strategy, _initProto;
let _ViDropdown;
_dec = t('vi-dropdown'), _dec1 = n({
    type: String
}), _dec2 = n({
    type: String
}), _dec3 = n({
    type: Boolean,
    reflect: true
}), _dec4 = n({
    type: String,
    reflect: true
});
new class extends _identity {
    constructor(){
        super(_ViDropdown), _initClass();
    }
    static{
        class ViDropdown extends (_ViElement = ViElement) {
            static{
                ({ e: [_init_placement, _init_trigger, _init_open, _init_strategy, _initProto], c: [_ViDropdown, _initClass] } = _apply_decs_2203_r(this, [
                    [
                        _dec1,
                        1,
                        "placement"
                    ],
                    [
                        _dec2,
                        1,
                        "trigger"
                    ],
                    [
                        _dec3,
                        1,
                        "open"
                    ],
                    [
                        _dec4,
                        1,
                        "strategy"
                    ]
                ], [
                    _dec
                ], _ViElement));
            }
            static styles = i`
    ${r(dropdownStyles)}
  `;
            #___private_placement_1 = (_initProto(this), _init_placement(this, 'bottom-start'));
            get placement() {
                return this.#___private_placement_1;
            }
            set placement(_v) {
                this.#___private_placement_1 = _v;
            }
            #___private_trigger_2 = _init_trigger(this, 'click');
            get trigger() {
                return this.#___private_trigger_2;
            }
            set trigger(_v) {
                this.#___private_trigger_2 = _v;
            }
            #___private_open_3 = _init_open(this, false);
            get open() {
                return this.#___private_open_3;
            }
            set open(_v) {
                this.#___private_open_3 = _v;
            }
            #___private_strategy_4 = _init_strategy(this, 'fixed');
            get strategy() {
                return this.#___private_strategy_4;
            }
            set strategy(_v) {
                this.#___private_strategy_4 = _v;
            }
            _focusEdgeOnOpen = null;
            connectedCallback() {
                super.connectedCallback();
                this.addEventListener('keydown', this._handleKeyDown);
            }
            disconnectedCallback() {
                super.disconnectedCallback();
                this.removeEventListener('keydown', this._handleKeyDown);
            }
            _isFocusInMenu(e) {
                return e.composedPath().some((node)=>node instanceof HTMLElement && node.tagName === 'VI-MENU');
            }
            _focusMenuEdge(edge) {
                const menu = this.querySelector('vi-menu');
                if (!menu) return;
                if (edge === 'last' && typeof menu.focusLastItem === 'function') {
                    menu.focusLastItem();
                } else if (typeof menu.focusFirstItem === 'function') {
                    menu.focusFirstItem();
                } else {
                    const selector = 'vi-menu-item:not([disabled])';
                    const items = menu.querySelectorAll(selector);
                    const target = edge === 'last' ? items[items.length - 1] : items[0];
                    target?.focus();
                }
            }
            _handleKeyDown = (e)=>{
                if (this._isFocusInMenu(e)) return;
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    const edge = e.key === 'ArrowUp' ? 'last' : 'first';
                    if (this.open) {
                        this._focusMenuEdge(edge);
                    } else {
                        this._focusEdgeOnOpen = edge;
                        this.open = true;
                    }
                    return;
                }
                if ((e.key === 'Enter' || e.key === ' ') && !this.open) {
                    this._focusEdgeOnOpen = 'first';
                }
            };
            _handleShow = ()=>{
                this.open = true;
                const edge = this._focusEdgeOnOpen ?? (this.trigger === 'hover' ? null : 'first');
                this._focusEdgeOnOpen = null;
                if (edge) {
                    requestAnimationFrame(()=>{
                        if (this.open) this._focusMenuEdge(edge);
                    });
                }
                this.dispatchEvent(new CustomEvent('vi-dropdown-open-change', {
                    detail: {
                        open: true
                    },
                    bubbles: true,
                    composed: true
                }));
            };
            _handleHide = ()=>{
                this._focusEdgeOnOpen = null;
                this.open = false;
                this.dispatchEvent(new CustomEvent('vi-dropdown-open-change', {
                    detail: {
                        open: false
                    },
                    bubbles: true,
                    composed: true
                }));
            };
            _handleMenuItemClick = ()=>{
                this.open = false;
            };
            render() {
                return b`
      <vi-popover
        class="vi-dropdown-popover"
        panel-role=""
        .strategy=${this.strategy}
        .placement=${this.placement}
        .trigger=${this.trigger}
        ?open=${this.open}
        @vi-popover-show=${this._handleShow}
        @vi-popover-hide=${this._handleHide}
        @vi-menu-item-click=${this._handleMenuItemClick}
      >
        <slot></slot>
        <slot name="content" slot="content"></slot>
      </vi-popover>
    `;
            }
        }
    }
}();

export { _ViDropdown as _ };
