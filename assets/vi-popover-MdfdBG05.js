import { r, i, A, b } from './iframe-l486jnTO.js';
import { V as ViElement, t, n } from './vi-element-GsgJXLAF.js';
import { e } from './query-CHb9Ft_d.js';
import { a as autoUpdate, c as computePosition, o as offset, f as flip, s as shift, b as size, d as arrow } from './floating-ui.dom-zHt8G71M.js';

const popoverStyles = "@charset \"UTF-8\";@layer reset,components,utilities;.popover-panel{display:flex;flex-direction:column;position:var(--vi-popover-position, absolute);top:0;left:0;width:max-content;max-width:var(--vi-popover-max-width, 20rem);background-color:var(--vi-popover-bg, var(--vi-color-background, #ffffff));border:1px solid var(--vi-popover-border-color, var(--vi-border-02, #eeeeee));border-radius:var(--vi-popover-radius, var(--vi-border-radius-md, 6px));box-shadow:var(--vi-popover-shadow, var(--vi-shadow-lg, 0 10px 15px -3px rgba(0, 0, 0, .05), 0 20px 25px -5px rgba(0, 0, 0, .1)));z-index:var(--vi-popover-z-index, 1060);opacity:0;visibility:hidden;pointer-events:none;transform:scale(.95);transition:opacity .15s ease,transform .15s ease,visibility 0s linear .15s}.popover-panel.open{opacity:1;visibility:visible;pointer-events:auto;transform:scale(1);transition:opacity .15s ease,transform .15s ease,visibility 0s linear 0s}.popover-panel .popover-header{padding:var(--vi-popover-header-padding, var(--vi-spacing-sm, .75rem) var(--vi-spacing-md, 1rem));border-bottom:1px solid var(--vi-popover-border-color, var(--vi-border-02, #eeeeee));font-weight:var(--vi-popover-title-weight, var(--vi-font-weight-medium, 500));font-size:var(--vi-popover-title-size, var(--vi-font-size-base, .875rem));color:var(--vi-popover-title-color, var(--vi-text-primary, #111827))}.popover-panel .popover-body{padding:var(--vi-popover-padding, var(--vi-spacing-md, 1rem));color:var(--vi-popover-color, var(--vi-text-secondary, #4b5563));font-size:var(--vi-popover-font-size, var(--vi-font-size-sm, .8125rem))}.popover-panel .popover-arrow{position:absolute;width:var(--vi-popover-arrow-size, .5rem);height:var(--vi-popover-arrow-size, .5rem);background-color:var(--vi-popover-bg, var(--vi-color-background, #ffffff));border:1px solid var(--vi-popover-border-color, var(--vi-border-02, #eeeeee));transform:rotate(45deg)}@media(prefers-reduced-motion:reduce){.popover-panel{transition:none}}:host{display:inline-block}";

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
var _dec, _initClass, _ViElement, _dec1, _dec2, _dec3, _dec4, _dec5, _dec6, _dec7, _dec8, _dec9, _dec10, _dec11, _dec12, _init_placement, _init_trigger, _init_title, _init_content, _init_open, _init_panelRole, _init_strategy, _init_popperOptions, _init__panel, _init__arrowEl, _init__defaultSlot, _init_accessibleName, _initProto;
let _ViPopover;
_dec = t('vi-popover'), _dec1 = n({
    type: String,
    reflect: true
}), _dec2 = n({
    type: String
}), _dec3 = n({
    type: String
}), _dec4 = n({
    type: String
}), _dec5 = n({
    type: Boolean,
    reflect: true
}), _dec6 = n({
    type: String,
    attribute: 'panel-role'
}), _dec7 = n({
    type: String,
    reflect: true
}), _dec8 = n({
    type: Object,
    attribute: 'popper-options',
    converter: {
        fromAttribute: (value)=>{
            if (value == null || value === '') return {};
            try {
                return JSON.parse(value);
            } catch  {
                return {};
            }
        }
    }
}), _dec9 = e('.popover-panel'), _dec10 = e('.popover-arrow'), _dec11 = e('slot:not([name])'), _dec12 = n({
    type: String,
    attribute: 'accessible-name'
});
new class extends _identity {
    constructor(){
        super(_ViPopover), _initClass();
    }
    static{
        class ViPopover extends (_ViElement = ViElement) {
            static{
                ({ e: [_init_placement, _init_trigger, _init_title, _init_content, _init_open, _init_panelRole, _init_strategy, _init_popperOptions, _init__panel, _init__arrowEl, _init__defaultSlot, _init_accessibleName, _initProto], c: [_ViPopover, _initClass] } = _apply_decs_2203_r(this, [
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
                        "title"
                    ],
                    [
                        _dec4,
                        1,
                        "content"
                    ],
                    [
                        _dec5,
                        1,
                        "open"
                    ],
                    [
                        _dec6,
                        1,
                        "panelRole"
                    ],
                    [
                        _dec7,
                        1,
                        "strategy"
                    ],
                    [
                        _dec8,
                        1,
                        "popperOptions"
                    ],
                    [
                        _dec9,
                        1,
                        "_panel"
                    ],
                    [
                        _dec10,
                        1,
                        "_arrowEl"
                    ],
                    [
                        _dec11,
                        1,
                        "_defaultSlot"
                    ],
                    [
                        _dec12,
                        1,
                        "accessibleName"
                    ]
                ], [
                    _dec
                ], _ViElement));
            }
            static styles = i`
    ${r(popoverStyles)}
  `;
            #___private_placement_1 = (_initProto(this), _init_placement(this, 'bottom'));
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
            #___private_title_3 = _init_title(this, '');
            get title() {
                return this.#___private_title_3;
            }
            set title(_v) {
                this.#___private_title_3 = _v;
            }
            #___private_content_4 = _init_content(this, '');
            get content() {
                return this.#___private_content_4;
            }
            set content(_v) {
                this.#___private_content_4 = _v;
            }
            #___private_open_5 = _init_open(this, false);
            get open() {
                return this.#___private_open_5;
            }
            set open(_v) {
                this.#___private_open_5 = _v;
            }
            #___private_panelRole_6 = _init_panelRole(this, 'dialog');
            get panelRole() {
                return this.#___private_panelRole_6;
            }
            set panelRole(_v) {
                this.#___private_panelRole_6 = _v;
            }
            #___private_strategy_7 = _init_strategy(this, 'absolute');
            get strategy() {
                return this.#___private_strategy_7;
            }
            set strategy(_v) {
                this.#___private_strategy_7 = _v;
            }
            #___private_popperOptions_8 = _init_popperOptions(this, {});
            get popperOptions() {
                return this.#___private_popperOptions_8;
            }
            set popperOptions(_v) {
                this.#___private_popperOptions_8 = _v;
            }
            #___private__panel_9 = _init__panel(this);
            get _panel() {
                return this.#___private__panel_9;
            }
            set _panel(_v) {
                this.#___private__panel_9 = _v;
            }
            #___private__arrowEl_10 = _init__arrowEl(this);
            get _arrowEl() {
                return this.#___private__arrowEl_10;
            }
            set _arrowEl(_v) {
                this.#___private__arrowEl_10 = _v;
            }
            #___private__defaultSlot_11 = _init__defaultSlot(this);
            get _defaultSlot() {
                return this.#___private__defaultSlot_11;
            }
            set _defaultSlot(_v) {
                this.#___private__defaultSlot_11 = _v;
            }
            _cleanupFloating;
            _triggerElement = null;
            _showTimeout;
            _hideTimeout;
            _contextMenuEvent;
            connectedCallback() {
                super.connectedCallback();
                document.addEventListener('click', this._handleDocumentClick);
                document.addEventListener('keydown', this._handleKeyDown);
                document.addEventListener('focusin', this._handleDocumentFocusIn);
            }
            disconnectedCallback() {
                super.disconnectedCallback();
                this._cleanupPosition();
                this._detachTriggerListeners();
                document.removeEventListener('click', this._handleDocumentClick);
                document.removeEventListener('keydown', this._handleKeyDown);
                document.removeEventListener('focusin', this._handleDocumentFocusIn);
                window.clearTimeout(this._showTimeout);
                window.clearTimeout(this._hideTimeout);
            }
            updated(changedProperties) {
                super.updated(changedProperties);
                if (changedProperties.has('trigger')) {
                    this._detachTriggerListeners();
                    this._attachTriggerListeners();
                }
                if (changedProperties.has('open')) {
                    const wasOpen = changedProperties.get('open');
                    if (this._triggerElement) {
                        this._triggerElement.setAttribute('aria-expanded', String(this.open));
                    }
                    if (this.open) {
                        this._setupPosition();
                        if (wasOpen === false || wasOpen === undefined) {
                            this.dispatchEvent(new CustomEvent('vi-popover-show', {
                                bubbles: true,
                                composed: true
                            }));
                        }
                    } else {
                        this._cleanupPosition();
                        if (wasOpen === true) {
                            this.dispatchEvent(new CustomEvent('vi-popover-hide', {
                                bubbles: true,
                                composed: true
                            }));
                        }
                    }
                } else if (this.open && (changedProperties.has('placement') || changedProperties.has('popperOptions') || changedProperties.has('strategy'))) {
                    this._setupPosition();
                }
            }
            _getActualTrigger(nodes) {
                for (const node of nodes){
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        const el = node;
                        if (el.tagName === 'SLOT') {
                            const slot = el;
                            const unwrapped = this._getActualTrigger(slot.assignedNodes({
                                flatten: true
                            }));
                            if (unwrapped) return unwrapped;
                        } else {
                            return el;
                        }
                    }
                }
                return null;
            }
            _handleSlotChange() {
                this._detachTriggerListeners();
                const nodes = this._defaultSlot?.assignedNodes({
                    flatten: true
                }) || [];
                this._triggerElement = this._getActualTrigger(nodes);
                if (this._triggerElement) {
                    if (!this._triggerElement.hasAttribute('aria-haspopup')) {
                        this._triggerElement.setAttribute('aria-haspopup', 'dialog');
                    }
                    this._triggerElement.setAttribute('aria-expanded', String(this.open));
                    this._attachTriggerListeners();
                    if (this.open) {
                        this._setupPosition();
                    }
                }
            }
            _attachTriggerListeners() {
                if (!this._triggerElement) return;
                if (this.trigger === 'click') {
                    this._triggerElement.addEventListener('click', this._handleTriggerClick);
                    this._triggerElement.addEventListener('keydown', this._handleTriggerKeyDown);
                } else if (this.trigger === 'hover') {
                    this._triggerElement.addEventListener('mouseenter', this._handleMouseEnter);
                    this._triggerElement.addEventListener('mouseleave', this._handleMouseLeave);
                    this.addEventListener('mouseenter', this._handleMouseEnter);
                    this.addEventListener('mouseleave', this._handleMouseLeave);
                } else if (this.trigger === 'focus') {
                    this.addEventListener('focusin', this._handleFocusIn);
                    this.addEventListener('focusout', this._handleFocusOut);
                } else if (this.trigger === 'contextmenu') {
                    this._triggerElement.addEventListener('contextmenu', this._handleContextMenu);
                }
            }
            _detachTriggerListeners() {
                if (!this._triggerElement) return;
                this._triggerElement.removeEventListener('click', this._handleTriggerClick);
                this._triggerElement.removeEventListener('keydown', this._handleTriggerKeyDown);
                this._triggerElement.removeEventListener('mouseenter', this._handleMouseEnter);
                this._triggerElement.removeEventListener('mouseleave', this._handleMouseLeave);
                this.removeEventListener('focusin', this._handleFocusIn);
                this.removeEventListener('focusout', this._handleFocusOut);
                this._triggerElement.removeEventListener('contextmenu', this._handleContextMenu);
                this.removeEventListener('mouseenter', this._handleMouseEnter);
                this.removeEventListener('mouseleave', this._handleMouseLeave);
            }
            _handleTriggerClick = ()=>{
                this.open = !this.open;
            };
            _handleTriggerKeyDown = (e)=>{
                if (this.trigger === 'click' && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    this._handleTriggerClick();
                }
            };
            _handleContextMenu = (e)=>{
                e.preventDefault();
                this._contextMenuEvent = e;
                if (this.open) {
                    this._setupPosition();
                } else {
                    this.open = true;
                }
            };
            _handleDocumentClick = (e)=>{
                if (!this.open) return;
                const path = e.composedPath();
                if (!path.includes(this)) {
                    this.open = false;
                }
            };
            _handleDocumentFocusIn = (e)=>{
                if (!this.open || this.trigger !== 'click') return;
                const path = e.composedPath();
                if (!path.includes(this)) {
                    this.open = false;
                }
            };
            _handleKeyDown = (e)=>{
                if (this.open && e.key === 'Escape') {
                    this.open = false;
                    if (this._triggerElement) {
                        this._triggerElement.focus();
                    }
                }
            };
            _handleMouseEnter = ()=>{
                window.clearTimeout(this._hideTimeout);
                this._showTimeout = window.setTimeout(()=>{
                    this.open = true;
                }, 100);
            };
            _handleMouseLeave = ()=>{
                window.clearTimeout(this._showTimeout);
                this._hideTimeout = window.setTimeout(()=>{
                    this.open = false;
                }, 100);
            };
            _handleFocusIn = ()=>{
                this.open = true;
            };
            _handleFocusOut = (e)=>{
                const relatedTarget = e.relatedTarget;
                if (relatedTarget !== this && !this.contains(relatedTarget) && !this.shadowRoot?.contains(relatedTarget)) {
                    this.open = false;
                }
            };
            _setupPosition() {
                if (!this._triggerElement || !this._panel) return;
                this._cleanupPosition();
                let referenceElement = this._triggerElement;
                if (this.trigger === 'contextmenu' && this._contextMenuEvent) {
                    const { clientX, clientY } = this._contextMenuEvent;
                    const virtualEl = {
                        contextElement: this._triggerElement,
                        getBoundingClientRect () {
                            return {
                                width: 0,
                                height: 0,
                                x: clientX,
                                y: clientY,
                                top: clientY,
                                left: clientX,
                                right: clientX,
                                bottom: clientY
                            };
                        }
                    };
                    referenceElement = virtualEl;
                }
                this._panel.style.position = this.strategy;
                this._cleanupFloating = autoUpdate(referenceElement, this._panel, ()=>{
                    if (!this._triggerElement || !this._panel) return;
                    computePosition(referenceElement, this._panel, {
                        strategy: this.strategy,
                        placement: this.placement,
                        middleware: [
                            offset(8),
                            flip({
                                padding: 8
                            }),
                            shift({
                                padding: 8
                            }),
                            size({
                                padding: 8,
                                apply ({ availableHeight, elements }) {
                                    const nextMaxHeight = `${Math.max(120, Math.floor(availableHeight))}px`;
                                    if (elements.floating.style.maxHeight !== nextMaxHeight) {
                                        elements.floating.style.maxHeight = nextMaxHeight;
                                    }
                                    if (elements.floating.style.overflowY !== 'auto') {
                                        elements.floating.style.overflowY = 'auto';
                                    }
                                }
                            }),
                            ...this._arrowEl ? [
                                arrow({
                                    element: this._arrowEl
                                })
                            ] : []
                        ],
                        ...this.popperOptions
                    }).then(({ x, y, placement, middlewareData })=>{
                        if (!this._panel) return;
                        Object.assign(this._panel.style, {
                            left: `${x}px`,
                            top: `${y}px`
                        });
                        if (middlewareData.arrow && this._arrowEl) {
                            const { x: arrowX, y: arrowY } = middlewareData.arrow;
                            const staticSide = {
                                top: 'bottom',
                                right: 'left',
                                bottom: 'top',
                                left: 'right'
                            }[placement.split('-')[0]];
                            Object.assign(this._arrowEl.style, {
                                left: arrowX != null ? `${arrowX}px` : '',
                                top: arrowY != null ? `${arrowY}px` : '',
                                right: '',
                                bottom: '',
                                [staticSide]: '-4px'
                            });
                            // Hide the "inner" borders of the rotated square so it blends perfectly with the panel
                            this._arrowEl.style.borderTopColor = staticSide === 'bottom' || staticSide === 'left' ? 'transparent' : '';
                            this._arrowEl.style.borderRightColor = staticSide === 'top' || staticSide === 'left' ? 'transparent' : '';
                            this._arrowEl.style.borderBottomColor = staticSide === 'top' || staticSide === 'right' ? 'transparent' : '';
                            this._arrowEl.style.borderLeftColor = staticSide === 'bottom' || staticSide === 'right' ? 'transparent' : '';
                        }
                    });
                });
            }
            _cleanupPosition() {
                if (this._cleanupFloating) {
                    this._cleanupFloating();
                    this._cleanupFloating = undefined;
                }
            }
            #___private_accessibleName_12 = _init_accessibleName(this, '');
            get accessibleName() {
                return this.#___private_accessibleName_12;
            }
            set accessibleName(_v) {
                this.#___private_accessibleName_12 = _v;
            }
            get _hasTitle() {
                return this.title !== '' || this.querySelector('[slot="title"]') !== null;
            }
            render() {
                const hasTitle = this._hasTitle;
                const role = this.panelRole && this.panelRole !== 'none' ? this.panelRole : A;
                return b`
      <slot @slotchange=${this._handleSlotChange}></slot>

      <div
        class="popover-panel ${this.open ? 'open' : ''}"
        role=${role}
        part="popover"
        ?inert=${!this.open}
        aria-labelledby=${hasTitle ? 'popover-title' : A}
        aria-label=${!hasTitle && this.accessibleName ? this.accessibleName : A}
        @mouseenter=${this.trigger === 'hover' ? this._handleMouseEnter : A}
        @mouseleave=${this.trigger === 'hover' ? this._handleMouseLeave : A}
      >
        ${hasTitle ? b`
              <div class="popover-header" part="header" id="popover-title">
                <slot name="title">${this.title}</slot>
              </div>
            ` : A}
        <div class="popover-body" part="body">
          <slot name="content">${this.content}</slot>
        </div>
        <div class="popover-arrow" part="arrow"></div>
      </div>
    `;
            }
        }
    }
}();
