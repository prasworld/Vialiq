import { r, i, b, A } from './iframe-l486jnTO.js';
import { V as ViElement, t, n } from './vi-element-GsgJXLAF.js';
import './vi-button-CUH-B0CV.js';
import './vi-divider-B8KaTnLc.js';
import './vi-dropdown-USDXPMkR.js';
import './vi-icon-CWPmeyED.js';
import './vi-menu-item-Dt7jlroC.js';

const kebabMenuStyles = "@charset \"UTF-8\";@layer reset,components,utilities;:host{display:inline-flex;align-items:center}:host([open]) vi-button{--vi-button-surface-ghost-background-color: var(--vi-layer-hover-01, #f3f4f6)}.kebab-trigger-icon{width:1rem;height:1rem;display:block;fill:currentColor}";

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
var _dec, _initClass, _ViElement, _dec1, _dec2, _dec3, _dec4, _dec5, _dec6, _init_placement, _init_size, _init_disabled, _init_ariaLabel, _init_open, _init_items, _initProto;
let _ViKebabMenu;
_dec = t('vi-kebab-menu'), _dec1 = n({
    type: String
}), _dec2 = n({
    type: String
}), _dec3 = n({
    type: Boolean,
    reflect: true
}), _dec4 = n({
    type: String,
    attribute: 'aria-label'
}), _dec5 = n({
    type: Boolean,
    reflect: true
}), _dec6 = n({
    attribute: false
});
new class extends _identity {
    constructor(){
        super(_ViKebabMenu), _initClass();
    }
    static{
        class ViKebabMenu extends (_ViElement = ViElement) {
            static{
                ({ e: [_init_placement, _init_size, _init_disabled, _init_ariaLabel, _init_open, _init_items, _initProto], c: [_ViKebabMenu, _initClass] } = _apply_decs_2203_r(this, [
                    [
                        _dec1,
                        1,
                        "placement"
                    ],
                    [
                        _dec2,
                        1,
                        "size"
                    ],
                    [
                        _dec3,
                        1,
                        "disabled"
                    ],
                    [
                        _dec4,
                        1,
                        "ariaLabel"
                    ],
                    [
                        _dec5,
                        1,
                        "open"
                    ],
                    [
                        _dec6,
                        1,
                        "items"
                    ]
                ], [
                    _dec
                ], _ViElement));
            }
            static shadowRootOptions = {
                ...ViElement.shadowRootOptions,
                delegatesFocus: true
            };
            static styles = i`
    ${r(kebabMenuStyles)}
  `;
            #___private_placement_1 = (_initProto(this), _init_placement(this, 'bottom-end'));
            get placement() {
                return this.#___private_placement_1;
            }
            set placement(_v) {
                this.#___private_placement_1 = _v;
            }
            #___private_size_2 = _init_size(this, 'sm');
            get size() {
                return this.#___private_size_2;
            }
            set size(_v) {
                this.#___private_size_2 = _v;
            }
            #___private_disabled_3 = _init_disabled(this, false);
            get disabled() {
                return this.#___private_disabled_3;
            }
            set disabled(_v) {
                this.#___private_disabled_3 = _v;
            }
            #___private_ariaLabel_4 = _init_ariaLabel(this, 'More actions');
            get ariaLabel() {
                return this.#___private_ariaLabel_4;
            }
            set ariaLabel(_v) {
                this.#___private_ariaLabel_4 = _v;
            }
            #___private_open_5 = _init_open(this, false);
            get open() {
                return this.#___private_open_5;
            }
            set open(_v) {
                this.#___private_open_5 = _v;
            }
            #___private_items_6 = _init_items(this);
            get items() {
                return this.#___private_items_6;
            }
            set items(_v) {
                this.#___private_items_6 = _v;
            }
            _handleOpenChange = (e)=>{
                e.stopPropagation();
                const nextOpen = Boolean(e.detail?.open);
                if (this.open === nextOpen) return;
                this.open = nextOpen;
                this.dispatchEvent(new CustomEvent('vi-kebab-menu-open-change', {
                    detail: {
                        open: nextOpen
                    },
                    bubbles: true,
                    composed: true
                }));
            };
            _restoreTriggerFocusIfInsideMenu() {
                const active = this.shadowRoot?.activeElement;
                const isInsideMenu = active?.tagName === 'VI-MENU' || active?.tagName === 'VI-MENU-ITEM';
                if (isInsideMenu) {
                    const trigger = this.shadowRoot?.querySelector('vi-button');
                    trigger?.focus();
                }
            }
            _handleItemClick = (e)=>{
                e.stopPropagation();
                const id = e.detail?.value ?? '';
                const item = this.items?.find((entry)=>entry.id === id);
                // Restore focus before emitting selection so if a consumer opens a modal
                // or drawer and moves focus there, the consumer's focus wins.
                this._restoreTriggerFocusIfInsideMenu();
                if (this.open) {
                    this.open = false;
                    this.dispatchEvent(new CustomEvent('vi-kebab-menu-open-change', {
                        detail: {
                            open: false
                        },
                        bubbles: true,
                        composed: true
                    }));
                }
                this.dispatchEvent(new CustomEvent('vi-kebab-menu-select', {
                    detail: {
                        id,
                        item
                    },
                    bubbles: true,
                    composed: true
                }));
            };
            _renderTriggerIcon() {
                return b`
      <svg
        slot="icon"
        class="kebab-trigger-icon"
        viewBox="0 0 16 16"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="8" cy="3" r="1.4"></circle>
        <circle cx="8" cy="8" r="1.4"></circle>
        <circle cx="8" cy="13" r="1.4"></circle>
      </svg>
    `;
            }
            _renderDataItems(items) {
                return items.map((item)=>item.divider ? b`<vi-divider aria-hidden="true"></vi-divider>` : b`
            <vi-menu-item
              .value=${item.id}
              ?disabled=${Boolean(item.disabled)}
              ?danger=${Boolean(item.danger)}
            >
              ${item.icon ? b`<vi-icon
                    name=${item.icon}
                    style="--vi-icon-size: 14px"
                  ></vi-icon>` : A}
              <span>${item.label}</span>
            </vi-menu-item>
          `);
            }
            static get observedAttributes() {
                return [
                    ...super.observedAttributes,
                    'tabindex'
                ];
            }
            _resolveInnerTabIndex(raw) {
                if (raw === null) return '0';
                const trimmed = raw.trim();
                return /^-?\d+$/.test(trimmed) ? trimmed : '0';
            }
            attributeChangedCallback(name, oldVal, newVal) {
                super.attributeChangedCallback(name, oldVal, newVal);
                if (name === 'tabindex' && oldVal !== newVal) {
                    const btn = this.shadowRoot?.querySelector('vi-button');
                    if (btn) {
                        btn.setAttribute('tabindex', this._resolveInnerTabIndex(newVal));
                    }
                }
            }
            render() {
                const hasDataItems = Array.isArray(this.items) && this.items.length > 0;
                return b`
      <vi-dropdown
        .placement=${this.placement}
        ?open=${this.open}
        @vi-dropdown-open-change=${this._handleOpenChange}
        @vi-menu-item-click=${this._handleItemClick}
      >
        <vi-button
          variant="ghost"
          icon-only
          .size=${this.size}
          ?disabled=${this.disabled}
          tabindex=${this._resolveInnerTabIndex(this.getAttribute('tabindex'))}
          aria-label=${this.ariaLabel}
          aria-haspopup="menu"
          aria-expanded=${this.open ? 'true' : 'false'}
        >
          ${this._renderTriggerIcon()}
        </vi-button>

        <vi-menu slot="content" aria-label=${this.ariaLabel}>
          ${hasDataItems ? this._renderDataItems(this.items) : b`<slot></slot>`}
        </vi-menu>
      </vi-dropdown>
    `;
            }
        }
    }
}();
