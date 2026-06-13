import {default as _helpers} from '../../ia/node_modules/ava-ia/helpers/index.js';

export default async function (state, actions) {
    if (state.isIntent) return _helpers.resolve(state);

    for (var rule in Config.modules.ntfy.rules) {
        var match = _helpers.syntax(state.sentence, Config.modules.ntfy.rules[rule]);
        if (match) break;
    }

    if (match) {
        state.isIntent = true;
        state.rule = rule;
        return _helpers.factoryActions(state, actions);
    } else {
        return _helpers.resolve(state);
    }
}
