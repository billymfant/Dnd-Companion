import sys, unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent/'lib'))
from local_model_format import bounded_schema, generation_complete
class LocalFormatTests(unittest.TestCase):
    def test_cutoff_never_complete(self):
        self.assertFalse(generation_complete([1,2,3],[99]))
        self.assertFalse(generation_complete([],[99]))
        self.assertTrue(generation_complete([1,99],[99,100]))
    def test_budgets_do_not_mutate_shared_schema(self):
        schema={'type':'object','properties':{'narration':{'type':'string'},'choices':{'type':'array','items':{'type':'string'}}}}
        result=bounded_schema(schema)
        self.assertEqual(result['properties']['narration']['maxLength'],700)
        self.assertEqual(result['properties']['choices']['maxItems'],3)
        self.assertNotIn('maxLength',schema['properties']['narration'])
if __name__=='__main__':unittest.main()
