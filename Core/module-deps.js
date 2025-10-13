// Module Dependencies Configuration
// Ensures modules load in the correct order

window.ModuleDependencies = {
    // Core modules dependencies
    'core/app.js': [],
    'core/config.js': [],
    'core/dom.js': [],
    'core/events.js': ['core/dom.js'], // Events needs DOM
    'core/storage.js': ['core/config.js'], // Storage needs config

    // UI modules dependencies
    'ui/messages.js': ['core/dom.js', 'core/events.js'],
    'ui/sidebar.js': ['core/dom.js', 'core/events.js'],
    'ui/input.js': ['core/dom.js', 'core/events.js'],
    'ui/notifications.js': ['core/dom.js'],

    // Features dependencies
    'features/chat.js': ['core/storage.js', 'ui/messages.js'],
    'features/gems.js': ['core/storage.js', 'core/dom.js'],
    'features/mcp.js': ['core/storage.js', 'core/dom.js', 'core/events.js'],
    'features/theme.js': ['core/storage.js', 'core/dom.js'],

    // Services dependencies
    'services/api.js': ['core/config.js'],

    // Utils dependencies
    'utils/helpers.js': [],

    // Enhancement dependencies
    'enhancements/performance.js': ['core/events.js'],
    'enhancements/keyboard.js': ['core/events.js', 'ui/notifications.js'],
    'enhancements/autosave.js': ['core/storage.js', 'core/events.js', 'ui/messages.js'],
    'enhancements/audio.js': ['core/events.js'],
    'enhancements/error-handler.js': ['core/events.js', 'ui/notifications.js'],
    'enhancements/loading.js': ['core/events.js', 'services/api.js'],

    // Get dependencies for a module
    getDependencies(modulePath) {
        return this[modulePath] || [];
    },

    // Sort modules by dependencies (topological sort)
    sortByDependencies(modules) {
        const sorted = [];
        const visited = new Set();
        const visiting = new Set();

        const visit = (module) => {
            if (visited.has(module)) return;
            if (visiting.has(module)) {
                console.warn(`[ModuleDeps] Circular dependency detected: ${module}`);
                return;
            }

            visiting.add(module);
            const deps = this.getDependencies(module);
            deps.forEach(dep => {
                if (modules.includes(dep)) {
                    visit(dep);
                }
            });
            visiting.delete(module);
            visited.add(module);
            sorted.push(module);
        };

        modules.forEach(module => visit(module));
        return sorted;
    }
};