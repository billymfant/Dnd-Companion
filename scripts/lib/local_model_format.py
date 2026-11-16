from copy import deepcopy

def bounded_schema(schema):
    value = deepcopy(schema)
    limits = {'narration':700,'summary':900,'private_memory':1400,'description':1400,'opening':700,'secrets':1400,'label':60,'action':150,'explanation':120,'tip':300,'title':90,'location':200,'combat':700}
    def walk(node, key=''):
        if node.get('type') == 'string':
            node['maxLength'] = limits.get(key,300)
            node['minLength'] = 1
        if node.get('type') == 'array':
            node['maxItems'] = 3 if key=='choices' else 10
            if key=='choices': node['minItems'] = 3
            walk(node['items'])
        for name, child in node.get('properties',{}).items(): walk(child,name)
    walk(value)
    return value

def generation_complete(token_ids, eos_ids):
    return bool(token_ids) and token_ids[-1] in set(eos_ids)
